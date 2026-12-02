import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import InvoiceModal from '../../components/InvoiceModal';
import { 
  Building2, 
  Users, 
  FileText, 
  DollarSign, 
  Calendar, 
  TrendingUp, 
  Download, 
  Printer, 
  Search, 
  Filter, 
  RefreshCw, 
  CheckCircle2, 
  XCircle,
  Clock, 
  AlertCircle,
  Eye, 
  CreditCard, 
  LogOut, 
  BarChart3, 
  PieChart, 
  Layers,
  ChevronRight,
  ShieldCheck,
  Check,
  X
} from 'lucide-react';

const KeuanganDashboard = () => {
  const { user, logout, switchAccount } = useAuth();
  const navigate = useNavigate();

  // Active Tab: 'overview', 'registrasi', 'lokasi', 'laporan'
  const [activeTab, setActiveTab] = useState('overview');

  // Filter Periode
  const [period, setPeriod] = useState('all'); // 'today', 'this_week', 'this_month', 'this_year', 'custom', 'all'
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Data states
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [registrasiList, setRegistrasiList] = useState([]);
  const [lokasiList, setLokasiList] = useState([]);
  const [regFilterStatus, setRegFilterStatus] = useState('ALL');
  const [lokFilterStatus, setLokFilterStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [selectedProofUrl, setSelectedProofUrl] = useState(null);
  const [rejectModalData, setRejectModalData] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionSuccessMsg, setActionSuccessMsg] = useState('');
  const [actionErrorMsg, setActionErrorMsg] = useState('');

  // Record Lokasi Modal
  const [recordModalBooking, setRecordModalBooking] = useState(null);
  const [recordActualStudents, setRecordActualStudents] = useState('');
  const [recordActualTeachers, setRecordActualTeachers] = useState('');
  const [recordPaymentMethod, setRecordPaymentMethod] = useState('Tunai');
  const [recordNotes, setRecordNotes] = useState('');

  // Invoice Modal
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [invoiceModalData, setInvoiceModalData] = useState(null);
  const [invoiceModalType, setInvoiceModalType] = useState('registrasi');

  // Load Dashboard Data
  const fetchDashboardData = async () => {
    setLoading(true);
    setActionSuccessMsg('');
    setActionErrorMsg('');
    try {
      const params = new URLSearchParams();
      if (period) params.append('period', period);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const [statsRes, regRes, lokRes] = await Promise.all([
        axios.get(`http://localhost:5000/api/keuangan/dashboard-stats?${params.toString()}`),
        axios.get(`http://localhost:5000/api/keuangan/registrasi?status=${regFilterStatus}`),
        axios.get(`http://localhost:5000/api/keuangan/lokasi?status=${lokFilterStatus}`)
      ]);

      setStats(statsRes.data);
      const regData = Array.isArray(regRes.data) ? regRes.data : (regRes.data?.data || []);
      const lokData = Array.isArray(lokRes.data) ? lokRes.data : (lokRes.data?.data || []);
      setRegistrasiList(regData);
      setLokasiList(lokData);
    } catch (err) {
      console.error('Error fetching keuangan data:', err);
      setActionErrorMsg('Gagal memuat data keuangan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [period, startDate, endDate, regFilterStatus, lokFilterStatus]);

  // Action: Verify Registrasi
  const handleVerifyRegistrasi = async (bookingId) => {
    if (!window.confirm('Verifikasi bukti pembayaran registrasi awal ini?')) return;
    setActionLoading(true);
    try {
      await axios.post(`http://localhost:5000/api/keuangan/registrasi/${bookingId}/verify`);
      setActionSuccessMsg('Registrasi awal berhasil diverifikasi.');
      fetchDashboardData();
    } catch (err) {
      setActionErrorMsg(err.response?.data?.message || 'Gagal memverifikasi registrasi.');
    } finally {
      setActionLoading(false);
    }
  };

  // Action: Reject Registrasi
  const handleRejectRegistrasi = async (e) => {
    e.preventDefault();
    if (!rejectionReason.trim()) {
      alert('Alasan penolakan wajib diisi!');
      return;
    }
    setActionLoading(true);
    try {
      await axios.post(`http://localhost:5000/api/keuangan/registrasi/${rejectModalData.id}/reject`, {
        reason: rejectionReason
      });
      setActionSuccessMsg('Pembayaran registrasi ditolak dengan catatan.');
      setRejectModalData(null);
      setRejectionReason('');
      fetchDashboardData();
    } catch (err) {
      setActionErrorMsg(err.response?.data?.message || 'Gagal menolak registrasi.');
    } finally {
      setActionLoading(false);
    }
  };

  // Open Record Lokasi Modal
  const openRecordModal = (booking) => {
    setRecordModalBooking(booking);
    setRecordActualStudents(booking.actualStudentCount || booking.studentCount || 20);
    setRecordActualTeachers(booking.actualTeacherCount || booking.teacherCount || 0);
    setRecordPaymentMethod(booking.locationPaymentMethod || 'Tunai');
    setRecordNotes(booking.locationPaymentNotes || '');
  };

  // Action: Submit Record Lokasi
  const handleRecordLokasiSubmit = async (e) => {
    e.preventDefault();
    const students = parseInt(recordActualStudents, 10);
    if (!students || students <= 0) {
      alert('Jumlah siswa aktual harus lebih dari 0!');
      return;
    }

    setActionLoading(true);
    try {
      await axios.post(`http://localhost:5000/api/keuangan/lokasi/${recordModalBooking.id}/record`, {
        actualStudentCount: students,
        actualTeacherCount: parseInt(recordActualTeachers, 10) || 0,
        paymentMethod: recordPaymentMethod,
        notes: recordNotes
      });
      setActionSuccessMsg('Pembayaran lokasi berhasil dicatat dan status telah LUNAS!');
      setRecordModalBooking(null);
      fetchDashboardData();
    } catch (err) {
      setActionErrorMsg(err.response?.data?.message || 'Gagal mencatat pembayaran lokasi.');
    } finally {
      setActionLoading(false);
    }
  };

  // Open Invoice Viewer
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

  // Export CSV
  const handleExportCSV = () => {
    window.open(`http://localhost:5000/api/keuangan/export?format=csv&period=${period}&startDate=${startDate}&endDate=${endDate}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 font-sans selection:bg-blue-600 selection:text-white pb-20">
      
      {/* Top Header Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            
            {/* Logos & Title */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <img src="/logo-upb.png" alt="Logo UPB Polinela" className="h-10 w-auto object-contain" />
                <img src="/logo-blu-speed.png" alt="Logo BLU Speed" className="h-10 w-auto object-contain" />
              </div>
              <div className="border-l border-slate-300 pl-4">
                <span className="text-base font-black text-slate-900 tracking-tight leading-none block">
                  KEUANGAN BLU POLINELA
                </span>
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-blue-700 block mt-0.5">
                  Pengelolaan & Verifikasi Pembayaran
                </span>
              </div>
            </div>

            {/* Profile & Controls */}
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-xs font-black text-slate-900">{user?.name || 'Staff Keuangan'}</span>
                <span className="text-[10px] uppercase font-bold text-slate-500">Unit Pengelola Bisnis</span>
              </div>

              <button
                onClick={() => { logout(); navigate('/staff/login'); }}
                title="Keluar"
                className="p-2.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 transition-colors cursor-pointer border border-slate-200"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        
        {/* Alerts */}
        {actionSuccessMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span className="font-bold">{actionSuccessMsg}</span>
            </div>
            <button onClick={() => setActionSuccessMsg('')} className="text-emerald-700 hover:text-emerald-900 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {actionErrorMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-600" />
              <span className="font-bold">{actionErrorMsg}</span>
            </div>
            <button onClick={() => setActionErrorMsg('')} className="text-rose-700 hover:text-rose-900 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation Tabs & Period Filter */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 bg-white p-4 rounded-3xl border border-slate-200 shadow-sm">
          
          {/* Main Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-blue-700 text-white shadow-md shadow-blue-600/20'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Ringkasan & Statistik</span>
            </button>

            <button
              onClick={() => setActiveTab('registrasi')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'registrasi'
                  ? 'bg-blue-700 text-white shadow-md shadow-blue-600/20'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              <span>Verifikasi Registrasi Awal</span>
              {stats?.registrasi?.menungguVerifikasi > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-900">
                  {stats.registrasi.menungguVerifikasi}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('lokasi')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'lokasi'
                  ? 'bg-blue-700 text-white shadow-md shadow-blue-600/20'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Pembayaran Lokasi</span>
            </button>

            <button
              onClick={() => setActiveTab('laporan')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'laporan'
                  ? 'bg-blue-700 text-white shadow-md shadow-blue-600/20'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Laporan & Ekspor</span>
            </button>
          </div>

          {/* Period Filter Selector */}
          <div className="flex flex-wrap items-center gap-2 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Periode:
            </span>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-600"
            >
              <option value="all">Semua Periode</option>
              <option value="today">Hari Ini</option>
              <option value="this_week">Minggu Ini</option>
              <option value="this_month">Bulan Ini</option>
              <option value="this_year">Tahun Ini</option>
              <option value="custom">Rentang Kustom...</option>
            </select>

            {period === 'custom' && (
              <div className="flex items-center gap-1 text-xs">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-xl px-2 py-1 text-xs"
                />
                <span className="text-slate-400">-</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-xl px-2 py-1 text-xs"
                />
              </div>
            )}

            <button
              onClick={fetchDashboardData}
              title="Perbarui Data"
              className="p-2 bg-slate-50 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors border border-slate-300 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

        </div>

        {/* ======================================================== */}
        {/* TAB 1: RINGKASAN & STATISTIK                             */}
        {/* ======================================================== */}
        {activeTab === 'overview' && (
          <div className="space-y-8 animate-in fade-in duration-200">
            
            {/* Top Metric Cards (3 Columns) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Card 1: Registrasi Awal */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xl relative overflow-hidden">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <span className="text-[11px] uppercase tracking-wider font-extrabold text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
                    Tahap 1: Registrasi Awal
                  </span>
                  <CreditCard className="w-5 h-5 text-blue-700" />
                </div>

                <div className="mt-4">
                  <span className="text-xs text-slate-500 font-bold block">Total Pendapatan Registrasi:</span>
                  <div className="text-3xl font-black text-blue-800 mt-1 font-mono">
                    Rp {Number(stats?.registrasi?.totalPendapatan || 0).toLocaleString('id-ID')}
                  </div>
                  <span className="text-[11px] text-slate-500 block mt-1">
                    ({stats?.registrasi?.terverifikasi || 0} booking terverifikasi × Rp 100.000)
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2 text-center text-xs pt-4 border-t border-slate-100">
                  <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-100">
                    <span className="font-black text-emerald-800 text-base block">{stats?.registrasi?.terverifikasi || 0}</span>
                    <span className="text-[10px] text-emerald-700 font-bold">Terverifikasi</span>
                  </div>
                  <div className="p-2 rounded-xl bg-amber-50 border border-amber-100">
                    <span className="font-black text-amber-800 text-base block">{stats?.registrasi?.menungguVerifikasi || 0}</span>
                    <span className="text-[10px] text-amber-700 font-bold">Menunggu</span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="font-black text-slate-700 text-base block">{stats?.registrasi?.belumBayar || 0}</span>
                    <span className="text-[10px] text-slate-500 font-bold">Belum Bayar</span>
                  </div>
                </div>
              </div>

              {/* Card 2: Pembayaran Peserta di Lokasi */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xl relative overflow-hidden">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <span className="text-[11px] uppercase tracking-wider font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                    Tahap 2: Pembayaran Lokasi
                  </span>
                  <Users className="w-5 h-5 text-emerald-700" />
                </div>

                <div className="mt-4">
                  <span className="text-xs text-slate-500 font-bold block">Total Pendapatan Peserta:</span>
                  <div className="text-3xl font-black text-emerald-700 mt-1 font-mono">
                    Rp {Number(stats?.lokasi?.totalPendapatan || 0).toLocaleString('id-ID')}
                  </div>
                  <span className="text-[11px] text-slate-500 block mt-1">
                    (Jumlah siswa aktual yang hadir × tarif resmi)
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2 text-center text-xs pt-4 border-t border-slate-100">
                  <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-100">
                    <span className="font-black text-emerald-800 text-base block">{stats?.lokasi?.lunas || 0}</span>
                    <span className="text-[10px] text-emerald-700 font-bold">Lunas</span>
                  </div>
                  <div className="p-2 rounded-xl bg-amber-50 border border-amber-100">
                    <span className="font-black text-amber-800 text-base block">{stats?.lokasi?.belumLunas || 0}</span>
                    <span className="text-[10px] text-amber-700 font-bold">Belum Lunas</span>
                  </div>
                  <div className="p-2 rounded-xl bg-blue-50 border border-blue-100">
                    <span className="font-black text-blue-800 text-base block">{stats?.lokasi?.totalKunjungan || 0}</span>
                    <span className="text-[10px] text-blue-700 font-bold">Total Kunjungan</span>
                  </div>
                </div>
              </div>

              {/* Card 3: Grand Total Pendapatan */}
              <div className="bg-gradient-to-br from-blue-900 to-indigo-950 text-white rounded-3xl p-6 border border-blue-900 shadow-xl relative overflow-hidden">
                <div className="flex items-center justify-between pb-4 border-b border-blue-800">
                  <span className="text-[11px] uppercase tracking-wider font-extrabold text-blue-200 bg-blue-800/80 px-3 py-1 rounded-full">
                    Total Pendapatan BLU
                  </span>
                  <DollarSign className="w-5 h-5 text-emerald-400" />
                </div>

                <div className="mt-4">
                  <span className="text-xs text-blue-300 font-bold block">Grand Total Penerimaan:</span>
                  <div className="text-3xl font-black text-white mt-1 font-mono">
                    Rp {Number(stats?.grandTotalPendapatan || 0).toLocaleString('id-ID')}
                  </div>
                  <span className="text-[11px] text-blue-300 block mt-1">
                    Registrasi Awal + Pembayaran Lokasi
                  </span>
                </div>

                <div className="mt-5 pt-4 border-t border-blue-800/80 text-xs space-y-1.5">
                  <div className="flex justify-between items-center text-blue-200">
                    <span>1. Registrasi Awal:</span>
                    <span className="font-mono font-bold text-white">Rp {Number(stats?.registrasi?.totalPendapatan || 0).toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between items-center text-blue-200">
                    <span>2. Pembayaran Lokasi:</span>
                    <span className="font-mono font-bold text-emerald-400">Rp {Number(stats?.lokasi?.totalPendapatan || 0).toLocaleString('id-ID')}</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Visualisasi & Analisis Data */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Distribution by Education Level */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xl">
                <h3 className="text-base font-black text-slate-900 mb-4 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-blue-700" />
                  Distribusi Kunjungan per Jenjang Pendidikan
                </h3>

                <div className="space-y-4">
                  {stats?.distribusiJenjang && stats.distribusiJenjang.length > 0 ? (
                    stats.distribusiJenjang.map((item, index) => {
                      const totalBookings = stats.registrasi.totalBooking || 1;
                      const percentage = Math.round((item.count / totalBookings) * 100);
                      return (
                        <div key={index} className="space-y-1.5">
                          <div className="flex justify-between items-center text-xs font-bold">
                            <span className="text-slate-700">{item.educationLevel || 'Umum'}</span>
                            <span className="text-slate-900 font-mono">{item.count} Kunjungan ({percentage}%)</span>
                          </div>
                          <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                            <div 
                              className="h-full bg-blue-700 rounded-full transition-all duration-500" 
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-xs text-slate-400 py-6 text-center">Belum ada data distribusi jenjang.</p>
                  )}
                </div>
              </div>

              {/* Popular Activities Breakdown */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xl">
                <h3 className="text-base font-black text-slate-900 mb-4 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-blue-700" />
                  Aktivitas Kunjungan Edukasi Terfavorit
                </h3>

                <div className="space-y-3">
                  {stats?.topActivities && stats.topActivities.length > 0 ? (
                    stats.topActivities.map((act, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200">
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-lg bg-blue-100 text-blue-800 font-black text-xs flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-bold text-slate-800">{act.name}</span>
                        </div>
                        <span className="text-xs font-black text-blue-700 bg-white px-3 py-1 rounded-xl border border-slate-200">
                          {act.count} kali dipilih
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 py-6 text-center">Belum ada data aktivitas terfavorit.</p>
                  )}
                </div>
              </div>

            </div>

          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: VERIFIKASI REGISTRASI AWAL                        */}
        {/* ======================================================== */}
        {activeTab === 'registrasi' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            
            {/* Filter Bar & Search */}
            <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Status:</span>
                <select
                  value={regFilterStatus}
                  onChange={(e) => setRegFilterStatus(e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="SUBMITTED">Menunggu Verifikasi Bukti</option>
                  <option value="VERIFIED">Terverifikasi</option>
                  <option value="UNPAID">Belum Upload Bukti</option>
                  <option value="REJECTED">Ditolak</option>
                </select>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Cari sekolah, pemesan, atau kode..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            {/* Table Registrasi Awal */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-700 font-extrabold uppercase tracking-wider border-b border-slate-200 text-[11px]">
                    <tr>
                      <th className="py-3.5 px-4">No. Invoice & Booking</th>
                      <th className="py-3.5 px-4">Sekolah / Instansi</th>
                      <th className="py-3.5 px-4">Tgl Kunjungan</th>
                      <th className="py-3.5 px-4">Biaya Registrasi</th>
                      <th className="py-3.5 px-4">Bukti Transfer</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-center">Aksi Verifikasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {registrasiList
                      .filter(b => {
                        if (!searchQuery) return true;
                        const q = searchQuery.toLowerCase();
                        return (
                          (b.schoolName && b.schoolName.toLowerCase().includes(q)) ||
                          (b.visitorName && b.visitorName.toLowerCase().includes(q)) ||
                          (b.bookingCode && b.bookingCode.toLowerCase().includes(q)) ||
                          (b.registrationInvoiceNo && b.registrationInvoiceNo.toLowerCase().includes(q))
                        );
                      })
                      .map((booking) => {
                        const isVerified = booking.registrationPaymentStatus === 'VERIFIED';
                        const isSubmitted = booking.registrationPaymentStatus === 'SUBMITTED';
                        const isRejected = booking.registrationPaymentStatus === 'REJECTED';
                        
                        return (
                          <tr key={booking.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3.5 px-4">
                              <span className="font-mono font-bold text-blue-700 block text-xs">
                                {booking.registrationInvoiceNo || `INV-REG-${booking.bookingCode}`}
                              </span>
                              <span className="font-mono text-[10px] text-slate-400 block">
                                {booking.bookingCode}
                              </span>
                            </td>

                            <td className="py-3.5 px-4">
                              <span className="font-bold text-slate-900 block">{booking.schoolName}</span>
                              <span className="text-[11px] text-slate-500">PIC: {booking.visitorName}</span>
                            </td>

                            <td className="py-3.5 px-4 font-bold text-slate-700">
                              {booking.visitDate}
                            </td>

                            <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                              Rp 100.000
                            </td>

                            <td className="py-3.5 px-4">
                              {booking.registrationProofUrl ? (
                                <button
                                  onClick={() => setSelectedProofUrl(booking.registrationProofUrl)}
                                  className="px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-[11px] font-bold border border-blue-200 flex items-center gap-1 cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Lihat Bukti</span>
                                </button>
                              ) : (
                                <span className="text-slate-400 text-[11px] italic">Belum diunggah</span>
                              )}
                            </td>

                            <td className="py-3.5 px-4">
                              <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                isVerified ? 'bg-emerald-100 text-emerald-800' :
                                isSubmitted ? 'bg-amber-100 text-amber-800' :
                                isRejected ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-600'
                              }`}>
                                {isVerified ? 'Terverifikasi' :
                                 isSubmitted ? 'Menunggu Cek' :
                                 isRejected ? 'Ditolak' : 'Belum Bayar'}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                {isSubmitted && (
                                  <>
                                    <button
                                      disabled={actionLoading}
                                      onClick={() => handleVerifyRegistrasi(booking.id)}
                                      className="p-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer"
                                      title="Terima / Verifikasi"
                                    >
                                      <Check className="w-4 h-4" />
                                    </button>
                                    <button
                                      disabled={actionLoading}
                                      onClick={() => setRejectModalData(booking)}
                                      className="p-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer"
                                      title="Tolak Pembayaran"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </>
                                )}

                                <button
                                  onClick={() => handleOpenInvoice(booking.id, 'registrasi')}
                                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold transition-all border border-slate-300 flex items-center gap-1 cursor-pointer"
                                  title="Cetak Invoice Registrasi"
                                >
                                  <Printer className="w-3.5 h-3.5 text-blue-700" />
                                  <span>Invoice 1</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    {registrasiList.length === 0 && (
                      <tr>
                        <td colSpan="7" className="py-8 text-center text-slate-400">
                          Tidak ada data registrasi pada filter ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 3: PEMBAYARAN LOKASI (HARI KUNJUNGAN)                */}
        {/* ======================================================== */}
        {activeTab === 'lokasi' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            
            {/* Header Instruction Banner */}
            <div className="bg-blue-50 border border-blue-200 p-5 rounded-3xl flex items-start gap-4">
              <ShieldCheck className="w-6 h-6 text-blue-700 shrink-0 mt-0.5" />
              <div className="text-xs text-blue-900 leading-relaxed">
                <h4 className="font-black text-sm uppercase tracking-wider mb-1">Pencatatan Pembayaran Peserta di Lokasi</h4>
                <p>
                  Pembayaran peserta dilakukan pada hari kunjungan berdasarkan <strong>jumlah peserta aktual yang hadir</strong>. 
                  Guru & pendamping adalah <strong>GRATIS (Rp 0)</strong>. Sistem otomatis menghitung total berdasarkan tarif resmi (Rp 35.000 / anak atau sesuai paket).
                </p>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Status Pembayaran Lokasi:</span>
                <select
                  value={lokFilterStatus}
                  onChange={(e) => setLokFilterStatus(e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none"
                >
                  <option value="ALL">Semua</option>
                  <option value="UNPAID">Belum Dibayar di Lokasi</option>
                  <option value="PAID">Lunas (Tercatat)</option>
                </select>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Cari sekolah, booking, atau invoice..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            {/* Table Pembayaran Lokasi */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-700 font-extrabold uppercase tracking-wider border-b border-slate-200 text-[11px]">
                    <tr>
                      <th className="py-3.5 px-4">No. Invoice Lokasi</th>
                      <th className="py-3.5 px-4">Sekolah / Instansi</th>
                      <th className="py-3.5 px-4">Tgl Kunjungan</th>
                      <th className="py-3.5 px-4">Peserta Aktual</th>
                      <th className="py-3.5 px-4">Pendamping (Gratis)</th>
                      <th className="py-3.5 px-4">Total Biaya Lokasi</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-center">Aksi Keuangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {lokasiList
                      .filter(b => {
                        if (!searchQuery) return true;
                        const q = searchQuery.toLowerCase();
                        return (
                          (b.schoolName && b.schoolName.toLowerCase().includes(q)) ||
                          (b.visitorName && b.visitorName.toLowerCase().includes(q)) ||
                          (b.bookingCode && b.bookingCode.toLowerCase().includes(q)) ||
                          (b.locationInvoiceNo && b.locationInvoiceNo.toLowerCase().includes(q))
                        );
                      })
                      .map((booking) => {
                        const isPaid = booking.locationPaymentStatus === 'PAID';
                        const actualStudents = booking.actualStudentCount || booking.studentCount;
                        const actualTeachers = booking.actualTeacherCount || booking.teacherCount || 0;
                        const totalLokasi = booking.locationPaymentTotal || (actualStudents * (booking.actualPricePerStudent || 35000));

                        return (
                          <tr key={booking.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3.5 px-4">
                              <span className="font-mono font-bold text-emerald-700 block text-xs">
                                {booking.locationInvoiceNo || (isPaid ? `INV-LOK-${booking.bookingCode}` : '-')}
                              </span>
                              <span className="font-mono text-[10px] text-slate-400 block">
                                {booking.bookingCode}
                              </span>
                            </td>

                            <td className="py-3.5 px-4">
                              <span className="font-bold text-slate-900 block">{booking.schoolName}</span>
                              <span className="text-[11px] text-slate-500">Paket: {booking.packageName}</span>
                            </td>

                            <td className="py-3.5 px-4 font-bold text-slate-700">
                              {booking.visitDate}
                            </td>

                            <td className="py-3.5 px-4">
                              <span className="font-bold text-slate-900">{actualStudents} Anak</span>
                              <span className="text-[10px] text-slate-400 block">(@ Rp 35.000)</span>
                            </td>

                            <td className="py-3.5 px-4">
                              <span className="font-bold text-emerald-700">{actualTeachers} Guru</span>
                              <span className="text-[10px] text-emerald-600 block">(Rp 0 / Gratis)</span>
                            </td>

                            <td className="py-3.5 px-4 font-mono font-black text-slate-900 text-sm">
                              Rp {Number(totalLokasi).toLocaleString('id-ID')}
                            </td>

                            <td className="py-3.5 px-4">
                              <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                isPaid ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-amber-100 text-amber-800 border border-amber-200'
                              }`}>
                                {isPaid ? 'Lunas' : 'Belum Lunas'}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                {!isPaid ? (
                                  <button
                                    onClick={() => openRecordModal(booking)}
                                    className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-black shadow-sm flex items-center gap-1 cursor-pointer transition-all hover:scale-105"
                                  >
                                    <CreditCard className="w-3.5 h-3.5" />
                                    <span>Catat Bayar</span>
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => handleOpenInvoice(booking.id, 'lokasi')}
                                    className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-black shadow-sm flex items-center gap-1 cursor-pointer transition-all hover:scale-105"
                                  >
                                    <Printer className="w-3.5 h-3.5" />
                                    <span>Invoice Lokasi</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    {lokasiList.length === 0 && (
                      <tr>
                        <td colSpan="8" className="py-8 text-center text-slate-400">
                          Tidak ada data kunjungan pada filter ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 4: LAPORAN KEUANGAN & EKSPOR                         */}
        {/* ======================================================== */}
        {activeTab === 'laporan' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            
            {/* Header Action Bar */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-black text-slate-900">Rekapitulasi Laporan Keuangan</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Laporan pembukuan seluruh transaksi resmi Kunjungan Edukasi BLU Polinela.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportCSV}
                  className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-black shadow-md flex items-center gap-2 cursor-pointer transition-all hover:scale-105"
                >
                  <Download className="w-4 h-4" />
                  <span>Ekspor CSV / Excel</span>
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-black shadow-md flex items-center gap-2 cursor-pointer transition-all hover:scale-105"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak Rekapitulasi</span>
                </button>
              </div>
            </div>

            {/* Report Table */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden print:border-none print:shadow-none">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-800 text-white font-extrabold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3 px-3">No</th>
                      <th className="py-3 px-3">No Invoice</th>
                      <th className="py-3 px-3">No Booking</th>
                      <th className="py-3 px-3">Instansi / Sekolah</th>
                      <th className="py-3 px-3">Tanggal</th>
                      <th className="py-3 px-3">Jenis Tagihan</th>
                      <th className="py-3 px-3 text-center">Peserta</th>
                      <th className="py-3 px-3 text-right">Nominal</th>
                      <th className="py-3 px-3 text-center">Status</th>
                      <th className="py-3 px-3">Petugas Pencatat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {/* Rows of Registrasi */}
                    {registrasiList.map((b, i) => (
                      <tr key={`reg-${b.id}`} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-mono">{i + 1}</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-blue-700">{b.registrationInvoiceNo || `INV-REG-${b.bookingCode}`}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-500">{b.bookingCode}</td>
                        <td className="py-2.5 px-3 font-bold">{b.schoolName}</td>
                        <td className="py-2.5 px-3">{b.visitDate}</td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                            Registrasi Awal
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center">Rombongan</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold">Rp 100.000</td>
                        <td className="py-2.5 px-3 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            b.registrationPaymentStatus === 'VERIFIED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {b.registrationPaymentStatus === 'VERIFIED' ? 'TERVERIFIKASI' : 'BELUM'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">Keuangan BLU</td>
                      </tr>
                    ))}

                    {/* Rows of Lokasi */}
                    {lokasiList.filter(b => b.locationPaymentStatus === 'PAID').map((b, i) => (
                      <tr key={`lok-${b.id}`} className="hover:bg-slate-50 bg-emerald-50/20">
                        <td className="py-2.5 px-3 font-mono">{registrasiList.length + i + 1}</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-emerald-700">{b.locationInvoiceNo || `INV-LOK-${b.bookingCode}`}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-500">{b.bookingCode}</td>
                        <td className="py-2.5 px-3 font-bold">{b.schoolName}</td>
                        <td className="py-2.5 px-3">{b.locationPaymentDate || b.visitDate}</td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            Peserta Lokasi
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center">{b.actualStudentCount} Anak</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-800">
                          Rp {Number(b.locationPaymentTotal).toLocaleString('id-ID')}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            LUNAS
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">{b.locationRecordedByName || 'Keuangan BLU'}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t-2 border-slate-800 font-extrabold bg-slate-50">
                    <tr>
                      <td colSpan="7" className="py-3 px-3 text-right uppercase tracking-wider text-slate-700">
                        Grand Total Pendapatan Diterima:
                      </td>
                      <td colSpan="3" className="py-3 px-3 text-right font-mono text-base text-blue-800">
                        Rp {Number(stats?.grandTotalPendapatan || 0).toLocaleString('id-ID')}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

          </div>
        )}

      </main>

      {/* ======================================================== */}
      {/* MODAL: PREVIEW BUKTI TRANSFER                            */}
      {/* ======================================================== */}
      {selectedProofUrl && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 text-slate-900 relative shadow-2xl">
            <button
              onClick={() => setSelectedProofUrl(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-base font-extrabold mb-4">Bukti Pembayaran Registrasi Awal</h3>
            <div className="bg-slate-100 rounded-2xl p-2 max-h-[70vh] overflow-y-auto flex items-center justify-center">
              <img
                src={selectedProofUrl.startsWith('http') || selectedProofUrl.startsWith('data:') ? selectedProofUrl : `http://localhost:5000${selectedProofUrl}`}
                alt="Bukti Transfer"
                className="max-h-[65vh] w-auto object-contain rounded-xl"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = 'https://placehold.co/400x300?text=Bukti+Transfer';
                }}
              />
            </div>
            <div className="mt-4 flex justify-end">
              <button
                onClick={() => setSelectedProofUrl(null)}
                className="px-5 py-2 bg-slate-200 text-slate-800 rounded-xl text-xs font-bold hover:bg-slate-300"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: TOLAK REGISTRASI DENGAN ALASAN                     */}
      {/* ======================================================== */}
      {rejectModalData && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 text-slate-900 shadow-2xl relative">
            <button
              onClick={() => { setRejectModalData(null); setRejectionReason(''); }}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-black text-rose-700 mb-2">Tolak Pembayaran Registrasi</h3>
            <p className="text-xs text-slate-600 mb-4">
              Booking: <strong className="text-slate-900">{rejectModalData.bookingCode}</strong> ({rejectModalData.schoolName})
            </p>

            <form onSubmit={handleRejectRegistrasi} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Alasan Penolakan (Wajib Diisi) *
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Contoh: Bukti transfer buram / nominal tidak sesuai / nama pengirim tidak cocok."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-rose-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setRejectModalData(null); setRejectionReason(''); }}
                  className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black rounded-xl shadow-md transition-all cursor-pointer"
                >
                  {actionLoading ? 'Menyimpan...' : 'Tolak Bukti Pembayaran'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: PENCATATAN PEMBAYARAN LOKASI (HARI KUNJUNGAN)      */}
      {/* ======================================================== */}
      {recordModalBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 text-slate-900 shadow-2xl relative">
            <button
              onClick={() => setRecordModalBooking(null)}
              className="absolute top-5 right-5 p-2 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-200">
              PENCATATAN DI LOKASI
            </span>

            <h3 className="text-xl font-black text-slate-900 mt-2 mb-1">
              Catat Pembayaran Peserta
            </h3>
            <p className="text-xs text-slate-500 mb-6">
              Instansi: <strong className="text-slate-900">{recordModalBooking.schoolName}</strong> ({recordModalBooking.bookingCode})
            </p>

            <form onSubmit={handleRecordLokasiSubmit} className="space-y-4">
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Jumlah Siswa Hadir *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={recordActualStudents}
                    onChange={(e) => setRecordActualStudents(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-sm font-bold text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">Tarif: Rp 35.000 / anak</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Guru / Pendamping (Gratis)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={recordActualTeachers}
                    onChange={(e) => setRecordActualTeachers(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-sm font-bold text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                  <span className="text-[10px] text-emerald-700 font-bold mt-0.5 block">Gratis (Rp 0)</span>
                </div>
              </div>

              {/* Total Calculation Preview */}
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                <span className="text-[11px] font-bold text-emerald-900 uppercase tracking-wider block">
                  Total Biaya yang Diterima di Lokasi:
                </span>
                <span className="text-2xl font-black text-emerald-700 font-mono">
                  Rp {Number((parseInt(recordActualStudents, 10) || 0) * 35000).toLocaleString('id-ID')}
                </span>
                <span className="text-[10px] text-emerald-800 block mt-1">
                  ({parseInt(recordActualStudents, 10) || 0} siswa × Rp 35.000, guru gratis)
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Metode Pembayaran *
                </label>
                <select
                  value={recordPaymentMethod}
                  onChange={(e) => setRecordPaymentMethod(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  <option value="Tunai">Tunai (Cash di Lokasi)</option>
                  <option value="QRIS">QRIS BLU Polinela</option>
                  <option value="Transfer BNI">Transfer Bank BNI Langsung</option>
                  <option value="EDC / Debit">Mesin EDC / Debit</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Catatan Transaksi (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Catatan kwitansi atau nama penyetor di lokasi"
                  value={recordNotes}
                  onChange={(e) => setRecordNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRecordModalBooking(null)}
                  className="px-4 py-2.5 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black rounded-xl shadow-md transition-all cursor-pointer"
                >
                  {actionLoading ? 'Menyimpan...' : 'Simpan Transaksi (LUNAS)'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: INVOICE CETAK RESMI (INVOICE 1 & 2)                */}
      {/* ======================================================== */}
      <InvoiceModal
        isOpen={invoiceModalOpen}
        onClose={() => setInvoiceModalOpen(false)}
        invoiceData={invoiceModalData}
        type={invoiceModalType}
      />

    </div>
  );
};

export default KeuanganDashboard;
