import React, { useState, useEffect } from 'react';
import api, { API_BASE_URL } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useFeedback } from '../../context/FeedbackContext';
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
  RefreshCw, 
  CheckCircle2, 
  AlertCircle,
  Eye, 
  CreditCard, 
  LogOut, 
  BarChart3, 
  PieChart, 
  Layers,
  ShieldCheck,
  Check,
  X,
  Award,
  Activity,
  User as UserIcon,
  Mail,
  Phone,
  Lock,
  Save,
  EyeOff,
  ChevronDown,
  ChevronUp,
  Plus,
  Edit3,
  Trash2
} from 'lucide-react';

const KEUANGAN_GUIDE_STEPS = [
  {
    num: '01',
    title: 'Pantau Registrasi Awal',
    desc: 'Persetujuan bukti transfer Rp 100.000 dilakukan khusus oleh Admin. Di tab Registrasi Awal Anda dapat memantau status, melihat bukti, dan mencetak Invoice 1.'
  },
  {
    num: '02',
    title: 'Pantau Pembayaran Lokasi',
    desc: 'Pencatatan pelunasan peserta di lokasi dilakukan khusus oleh Admin. Di tab Pembayaran Lokasi Anda dapat memantau status dan mencetak Invoice Lokasi.'
  },
  {
    num: '03',
    title: 'Analitik & Pengguna',
    desc: 'Pantau kas riil BLU dan tren kunjungan di Analitik Pimpinan, serta lihat daftar akun pada tab Pengguna Terdaftar.'
  },
  {
    num: '04',
    title: 'Ekspor Laporan & Invoice',
    desc: 'Unduh laporan CSV/Excel atau cetak rekapitulasi PDF di tab Laporan & Ekspor, serta cetak Invoice 1 dan Invoice 2 kapan saja.'
  }
];

const CHART_COLORS = ['#1d4ed8', '#15803d', '#d97706', '#475569', '#0284c7', '#059669'];

const SimpleDonutChart = ({ data = [], labelKey, valueKey, centerLabel }) => {
  const total = data.reduce((sum, item) => sum + (Number(item[valueKey]) || 0), 0);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] items-center gap-5">
      <div className="relative mx-auto h-36 w-36">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" role="img" aria-label={`${centerLabel}: ${total}`}>
          <circle cx="50" cy="50" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="14" />
          {total > 0 && data.map((item, idx) => {
            const val = Number(item[valueKey]) || 0;
            const seg = (val / total) * circumference;
            const dashOffset = offset;
            offset += seg;
            if (val <= 0) return null;
            return (
              <circle
                key={`${item[labelKey]}-${idx}`}
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={CHART_COLORS[idx % CHART_COLORS.length]}
                strokeWidth="14"
                strokeDasharray={`${seg} ${circumference - seg}`}
                strokeDashoffset={-dashOffset}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-black text-slate-900">{total.toLocaleString('id-ID')}</span>
          <span className="text-xs font-bold text-slate-600 text-center px-2">{centerLabel}</span>
        </div>
      </div>
      <div className="space-y-2">
        {data.length > 0 ? data.map((item, idx) => {
          const val = Number(item[valueKey]) || 0;
          const pct = total > 0 ? Math.round((val / total) * 100) : 0;
          return (
            <div key={`${item[labelKey]}-${idx}`} className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                <span className="font-bold text-slate-700 truncate">{item[labelKey]}</span>
              </div>
              <span className="font-mono font-black text-slate-900 shrink-0">{val} ({pct}%)</span>
            </div>
          );
        }) : (
          <p className="text-xs text-slate-600">Belum ada data pada periode ini.</p>
        )}
      </div>
    </div>
  );
};

const KeuanganDashboard = () => {
  const { user, logout, updateProfile, changeStaffPassword } = useAuth();
  const { showToast, confirmAction } = useFeedback();
  const navigate = useNavigate();
  const canManageUsers = user?.role === 'pimpinan';

  // Active Tab: 'overview', 'pimpinan', 'registrasi', 'lokasi', 'laporan', 'users', 'profile'
  const [activeTab, setActiveTab] = useState(user?.role === 'pimpinan' ? 'pimpinan' : 'overview');
  const [showGuide, setShowGuide] = useState(true);

  // Filter Periode
  const [period, setPeriod] = useState('all'); // 'today', 'this_week', 'this_month', 'this_year', 'custom', 'all'
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Data states
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [registrasiList, setRegistrasiList] = useState([]);
  const [lokasiList, setLokasiList] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [usersError, setUsersError] = useState('');
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    phone: '',
    institutionName: '',
    role: 'user',
    password: ''
  });
  const [savingUser, setSavingUser] = useState(false);
  const [busyUserId, setBusyUserId] = useState(null);
  const [regFilterStatus, setRegFilterStatus] = useState('ALL');
  const [lokFilterStatus, setLokFilterStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [selectedProofUrl, setSelectedProofUrl] = useState(null);
  const [actionSuccessMsg, setActionSuccessMsg] = useState('');
  const [actionErrorMsg, setActionErrorMsg] = useState('');

  // Invoice Modal
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [invoiceModalData, setInvoiceModalData] = useState(null);
  const [invoiceModalType, setInvoiceModalType] = useState('registrasi');

  // Profile & Password Form State
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    institutionName: user?.institutionName || ''
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState({ type: '', message: '' });

  const [passwordForm, setPasswordForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showOldPass, setShowOldPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        phone: user.phone || '',
        institutionName: user.institutionName || ''
      });
    }
  }, [user]);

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

      const regParams = new URLSearchParams(params);
      regParams.append('status', regFilterStatus === 'ALL' ? 'all' : regFilterStatus);
      regParams.append('limit', '500');

      const lokParams = new URLSearchParams(params);
      lokParams.append('status', lokFilterStatus);
      lokParams.append('limit', '500');

      setUsersError('');
      const [statsRes, regRes, lokRes, usersRes] = await Promise.all([
        api.get(`/api/keuangan/dashboard-stats?${params.toString()}`),
        api.get(`/api/keuangan/registrasi?${regParams.toString()}`),
        api.get(`/api/keuangan/lokasi?${lokParams.toString()}`),
        api.get('/api/auth/users').catch((err) => {
          setUsersError(err.response?.data?.message || 'Gagal memuat daftar pengguna. Pastikan server backend sudah di-restart.');
          return { data: [] };
        })
      ]);

      setStats(statsRes.data);
      const regData = Array.isArray(regRes.data) ? regRes.data : (regRes.data?.data || []);
      const lokData = Array.isArray(lokRes.data) ? lokRes.data : (lokRes.data?.data || []);
      setRegistrasiList(regData);
      setLokasiList(lokData);
      setUsersList(Array.isArray(usersRes.data) ? usersRes.data : []);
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

  useEffect(() => {
    if (!selectedProofUrl && !userModalOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (userModalOpen) setUserModalOpen(false);
        else if (selectedProofUrl) setSelectedProofUrl(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedProofUrl, userModalOpen]);

  // Action: Save Profile
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileFeedback({ type: '', message: '' });
    if (!profileForm.name.trim() || !profileForm.phone.trim()) {
      setProfileFeedback({ type: 'error', message: 'Nama lengkap dan nomor telepon wajib diisi.' });
      return;
    }
    setSavingProfile(true);
    const res = await updateProfile({
      name: profileForm.name.trim(),
      phone: profileForm.phone.trim(),
      institutionName: profileForm.institutionName.trim()
    });
    setSavingProfile(false);
    if (res.success) {
      setProfileFeedback({ type: 'success', message: res.message || 'Profil berhasil diperbarui.' });
      showToast('Profil berhasil diperbarui.', 'success');
    } else {
      setProfileFeedback({ type: 'error', message: res.message || 'Gagal memperbarui profil.' });
    }
  };

  // Action: Change Password
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordFeedback({ type: '', message: '' });
    if (!passwordForm.oldPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      setPasswordFeedback({ type: 'error', message: 'Mohon lengkapi seluruh kolom kata sandi.' });
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      setPasswordFeedback({ type: 'error', message: 'Kata sandi baru minimal harus 6 karakter.' });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordFeedback({ type: 'error', message: 'Konfirmasi kata sandi baru tidak cocok.' });
      return;
    }
    if (passwordForm.oldPassword === passwordForm.newPassword) {
      setPasswordFeedback({ type: 'error', message: 'Kata sandi baru harus berbeda dari kata sandi lama.' });
      return;
    }
    setSavingPassword(true);
    const res = await changeStaffPassword(passwordForm.oldPassword, passwordForm.newPassword);
    setSavingPassword(false);
    if (res.success) {
      setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordFeedback({ type: 'success', message: res.message || 'Kata sandi berhasil diperbarui.' });
      showToast('Kata sandi berhasil diperbarui.', 'success');
    } else {
      setPasswordFeedback({ type: 'error', message: res.message || 'Gagal memperbarui kata sandi.' });
    }
  };

  // User Account Management (Pimpinan & Admin)
  const handleOpenCreateUser = () => {
    setEditingUser(null);
    setUserForm({ name: '', email: '', phone: '', institutionName: '', role: 'user', password: '' });
    setUserModalOpen(true);
  };

  const handleOpenEditUser = (targetUser) => {
    setEditingUser(targetUser);
    setUserForm({
      name: targetUser.name || '',
      email: targetUser.email || '',
      phone: targetUser.phone || '',
      institutionName: targetUser.institutionName || '',
      role: targetUser.role || 'user',
      password: ''
    });
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    if (!userForm.name.trim() || (!editingUser && (!userForm.email.trim() || !userForm.password))) {
      showToast('Mohon lengkapi data wajib akun.', 'warning');
      return;
    }
    setSavingUser(true);
    try {
      const payload = {
        name: userForm.name.trim(),
        phone: userForm.phone.trim(),
        institutionName: userForm.institutionName.trim(),
        role: userForm.role,
        ...(editingUser ? {} : { email: userForm.email.trim() }),
        ...(userForm.password.trim() ? { password: userForm.password.trim() } : {})
      };
      const res = editingUser
        ? await api.put(`/api/auth/users/${editingUser.id}`, payload)
        : await api.post('/api/auth/users', payload);
      showToast(res.data?.message || 'Akun berhasil disimpan.', 'success');
      setUserModalOpen(false);
      setEditingUser(null);
      fetchDashboardData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Gagal menyimpan akun pengguna.', 'error');
    } finally {
      setSavingUser(false);
    }
  };

  const handleToggleUserStatus = async (targetUser) => {
    if (Number(targetUser.id) === Number(user?.id)) {
      showToast('Anda tidak dapat menonaktifkan akun Anda sendiri.', 'warning');
      return;
    }
    setBusyUserId(targetUser.id);
    try {
      const res = await api.patch(`/api/auth/users/${targetUser.id}/status`);
      showToast(res.data?.message || 'Status akun diperbarui.', 'success');
      fetchDashboardData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Gagal mengubah status akun.', 'error');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleDeleteUser = async (targetUser) => {
    if (Number(targetUser.id) === Number(user?.id)) {
      showToast('Anda tidak dapat menghapus akun Anda sendiri.', 'warning');
      return;
    }
    const ok = await confirmAction({
      title: 'Hapus Akun Pengguna',
      message: `Hapus akun "${targetUser.name}" (${targetUser.email}) secara permanen? Riwayat transaksi booking tetap tersimpan untuk laporan.`,
      confirmText: 'Ya, Hapus Akun',
      cancelText: 'Batal'
    });
    if (!ok) return;

    setBusyUserId(targetUser.id);
    try {
      const res = await api.delete(`/api/auth/users/${targetUser.id}`);
      showToast(res.data?.message || 'Akun berhasil dihapus.', 'success');
      fetchDashboardData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Gagal menghapus akun pengguna.', 'error');
    } finally {
      setBusyUserId(null);
    }
  };

  // Open Invoice Viewer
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

  // Export CSV (dengan header Authorization via instance api)
  const handleExportCSV = async () => {
    try {
      const params = { format: 'csv', period };
      if (period === 'custom' && startDate && endDate) {
        params.startDate = startDate;
        params.endDate = endDate;
      }
      const res = await api.get('/api/keuangan/export', {
        params,
        responseType: 'blob'
      });
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'laporan-keuangan-polinela.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast('Laporan CSV berhasil diunduh.', 'success');
    } catch (err) {
      showToast('Gagal mengunduh laporan CSV.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 font-sans selection:bg-blue-600 selection:text-white pb-20">
      
      {/* Top Header Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-3 min-h-[68px] py-2.5">
            
            {/* Logos & Title */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-center gap-2 shrink-0">
                <img
                  src="/logo-upb-sm.png"
                  alt="Logo UPB Polinela"
                  width="40"
                  height="40"
                  className="h-9 sm:h-10 w-auto object-contain"
                />
                <img
                  src="/logo-blu-speed-sm.png"
                  alt="Logo BLU Speed"
                  width="58"
                  height="40"
                  className="h-9 sm:h-10 w-auto object-contain"
                />
              </div>
              <div className="border-l border-slate-300 pl-3 min-w-0">
                <span className="text-sm sm:text-base font-black text-slate-900 tracking-tight leading-tight block truncate">
                  KEUANGAN &amp; PIMPINAN UPB POLINELA
                </span>
                <span className="text-xs font-semibold text-blue-700 hidden sm:block mt-0.5 truncate">
                  Pengelolaan Pembayaran, Analitik &amp; Pelaporan BLU
                </span>
              </div>
            </div>

            {/* Profile & Controls */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-xs font-black text-slate-900">{user?.name || 'Staff Keuangan'}</span>
                <span className="text-xs font-bold text-blue-700">
                  {user?.role === 'pimpinan'
                    ? 'Pimpinan UPB (Eksekutif)'
                    : user?.role === 'admin'
                    ? 'Administrator UPB'
                    : 'Keuangan UPB Polinela'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => { logout(); navigate('/staff/login'); }}
                title="Keluar"
                aria-label="Keluar dari akun"
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 transition-colors cursor-pointer border border-slate-200"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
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
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span className="font-bold">{actionSuccessMsg}</span>
            </div>
            <button
              type="button"
              aria-label="Tutup pesan sukses"
              onClick={() => setActionSuccessMsg('')}
              className="p-2 text-emerald-700 hover:text-emerald-900 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {actionErrorMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" aria-hidden="true" />
              <span className="font-bold">{actionErrorMsg}</span>
            </div>
            <button
              type="button"
              aria-label="Tutup pesan error"
              onClick={() => setActionErrorMsg('')}
              className="p-2 text-rose-700 hover:text-rose-900 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Navigation Tabs & Period Filter */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 mb-6 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-sm print:hidden">
          
          {/* Main Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={activeTab === 'overview'}
              onClick={() => setActiveTab('overview')}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'overview'
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Ringkasan</span>
            </button>

            <button
              type="button"
              aria-pressed={activeTab === 'pimpinan'}
              onClick={() => setActiveTab('pimpinan')}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'pimpinan'
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <TrendingUp className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Analitik Pimpinan</span>
            </button>

            <button
              type="button"
              aria-pressed={activeTab === 'registrasi'}
              onClick={() => setActiveTab('registrasi')}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'registrasi'
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <CreditCard className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Registrasi Awal</span>
              {stats?.registrasi?.menungguVerifikasi > 0 && (
                <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-amber-400 text-slate-900">
                  {stats.registrasi.menungguVerifikasi}
                </span>
              )}
            </button>

            <button
              type="button"
              aria-pressed={activeTab === 'lokasi'}
              onClick={() => setActiveTab('lokasi')}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'lokasi'
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Pembayaran Lokasi</span>
            </button>

            <button
              type="button"
              aria-pressed={activeTab === 'laporan'}
              onClick={() => setActiveTab('laporan')}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'laporan'
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Laporan &amp; Ekspor</span>
            </button>

            <button
              type="button"
              aria-pressed={activeTab === 'users'}
              onClick={() => setActiveTab('users')}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'users'
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Pengguna Terdaftar</span>
            </button>

            <button
              type="button"
              aria-pressed={activeTab === 'profile'}
              onClick={() => setActiveTab('profile')}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'profile'
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <UserIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Profil Saya</span>
            </button>
          </div>

          {/* Period Filter Selector (hidden on Users & Profile tabs) */}
          {activeTab !== 'profile' && activeTab !== 'users' && (
            <div className="flex flex-wrap items-center gap-2 border-t xl:border-t-0 pt-3 xl:pt-0 border-slate-100 shrink-0">
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Periode:
              </span>
              <select
                aria-label="Filter periode laporan"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="min-h-[40px] bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 focus-visible:ring-2 focus-visible:ring-blue-500 focus:border-blue-600"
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
                    aria-label="Tanggal mulai"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="min-h-[40px] bg-slate-50 border border-slate-300 rounded-xl px-2 py-1 text-xs"
                  />
                  <span className="text-slate-500">-</span>
                  <input
                    type="date"
                    aria-label="Tanggal akhir"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="min-h-[40px] bg-slate-50 border border-slate-300 rounded-xl px-2 py-1 text-xs"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={fetchDashboardData}
                title="Perbarui Data"
                aria-label="Perbarui data keuangan"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center bg-slate-50 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors border border-slate-300 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          )}

        </div>

        {/* Panduan Operasional Keuangan & Pimpinan */}
        {(activeTab === 'overview' || activeTab === 'pimpinan') && (
          <section aria-labelledby="keuangan-guide-heading" className="mb-6 rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden print:hidden">
            <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4 border-b border-slate-100">
              <div>
                <h2 id="keuangan-guide-heading" className="text-sm sm:text-base font-extrabold text-slate-900">
                  Panduan Operasional Keuangan &amp; Pimpinan
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Ringkasan alur verifikasi registrasi awal, pencatatan pembayaran lokasi, analitik eksekutif, dan ekspor laporan.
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
              <ol className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {KEUANGAN_GUIDE_STEPS.map((step) => (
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
        )}

        {/* ======================================================== */}
        {/* TAB 1: RINGKASAN & STATISTIK                             */}
        {/* ======================================================== */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            
            {/* Top Metric Cards (3 Columns) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Card 1: Registrasi Awal */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm relative overflow-hidden">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <span className="text-xs uppercase tracking-wider font-extrabold text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
                    Tahap 1: Registrasi Awal
                  </span>
                  <CreditCard className="w-5 h-5 text-blue-700" />
                </div>

                <div className="mt-4">
                  <span className="text-xs text-slate-500 font-bold block">Total Pendapatan Registrasi:</span>
                  <div className="text-3xl font-black text-blue-800 mt-1 font-mono">
                    Rp {Number(stats?.registrasi?.totalPendapatan || 0).toLocaleString('id-ID')}
                  </div>
                  <span className="text-xs text-slate-500 block mt-1">
                    ({stats?.registrasi?.terverifikasi || 0} booking terverifikasi × Rp 100.000)
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2 text-center text-xs pt-4 border-t border-slate-100">
                  <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-100">
                    <span className="font-black text-emerald-800 text-base block">{stats?.registrasi?.terverifikasi || 0}</span>
                    <span className="text-xs text-emerald-700 font-bold">Terverifikasi</span>
                  </div>
                  <div className="p-2 rounded-xl bg-amber-50 border border-amber-100">
                    <span className="font-black text-amber-800 text-base block">{stats?.registrasi?.menungguVerifikasi || 0}</span>
                    <span className="text-xs text-amber-700 font-bold">Menunggu</span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="font-black text-slate-700 text-base block">{stats?.registrasi?.belumBayar || 0}</span>
                    <span className="text-xs text-slate-500 font-bold">Belum Bayar</span>
                  </div>
                </div>
              </div>

              {/* Card 2: Pembayaran Peserta di Lokasi */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm relative overflow-hidden">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <span className="text-xs uppercase tracking-wider font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                    Tahap 2: Pembayaran Lokasi
                  </span>
                  <Users className="w-5 h-5 text-emerald-700" />
                </div>

                <div className="mt-4">
                  <span className="text-xs text-slate-500 font-bold block">Total Pendapatan Peserta:</span>
                  <div className="text-3xl font-black text-emerald-700 mt-1 font-mono">
                    Rp {Number(stats?.lokasi?.totalPendapatan || 0).toLocaleString('id-ID')}
                  </div>
                  <span className="text-xs text-slate-500 block mt-1">
                    (Jumlah siswa aktual yang hadir × tarif resmi)
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2 text-center text-xs pt-4 border-t border-slate-100">
                  <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-100">
                    <span className="font-black text-emerald-800 text-base block">{stats?.lokasi?.lunas || 0}</span>
                    <span className="text-xs text-emerald-700 font-bold">Lunas</span>
                  </div>
                  <div className="p-2 rounded-xl bg-amber-50 border border-amber-100">
                    <span className="font-black text-amber-800 text-base block">{stats?.lokasi?.belumLunas || 0}</span>
                    <span className="text-xs text-amber-700 font-bold">Belum Lunas</span>
                  </div>
                  <div className="p-2 rounded-xl bg-blue-50 border border-blue-100">
                    <span className="font-black text-blue-800 text-base block">{stats?.lokasi?.totalKunjungan || 0}</span>
                    <span className="text-xs text-blue-700 font-bold">Total Kunjungan</span>
                  </div>
                </div>
              </div>

              {/* Card 3: Grand Total Pendapatan */}
              <div className="bg-blue-900 text-white rounded-2xl p-6 border border-blue-800 shadow-sm relative overflow-hidden">
                <div className="flex items-center justify-between pb-4 border-b border-blue-800">
                  <span className="text-xs uppercase tracking-wider font-extrabold text-blue-200 bg-blue-800/80 px-3 py-1 rounded-full">
                    Total Pendapatan BLU
                  </span>
                  <DollarSign className="w-5 h-5 text-emerald-400" />
                </div>

                <div className="mt-4">
                  <span className="text-xs text-blue-300 font-bold block">Grand Total Penerimaan:</span>
                  <div className="text-3xl font-black text-white mt-1 font-mono">
                    Rp {Number(stats?.grandTotalPendapatan || 0).toLocaleString('id-ID')}
                  </div>
                  <span className="text-xs text-blue-300 block mt-1">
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
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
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
                    <p className="text-xs text-slate-500 py-6 text-center">Belum ada data distribusi jenjang.</p>
                  )}
                </div>
              </div>

              {/* Popular Activities Breakdown */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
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
                    <p className="text-xs text-slate-500 py-6 text-center">Belum ada data aktivitas terfavorit.</p>
                  )}
                </div>
              </div>

            </div>

          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 1B: ANALITIK PIMPINAN UPB (PENGAMBIL KEPUTUSAN)      */}
        {/* ======================================================== */}
        {activeTab === 'pimpinan' && (
          <div className="space-y-8">

            {/* Banner Peran Pimpinan UPB sesuai Proposal */}
            <div className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-blue-200 mb-1">
                  Modul Analitik Pimpinan UPB Polinela
                </p>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                  Dashboard Eksekutif & Transparansi Kas Riil BLU
                </h2>
                <p className="text-xs text-blue-200/90 mt-1 max-w-2xl">
                  Pemantauan kinerja kunjungan edukasi, tren pendapatan riil terpisah (Registrasi Awal vs Pembayaran Lokasi), serta evaluasi minat aktivitas & paket untuk pengambilan keputusan pimpinan.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="min-h-[44px] px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>Ekspor CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[44px] px-4 py-2 bg-white/15 hover:bg-white/25 text-white border border-white/25 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors print:hidden"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak PDF</span>
                </button>
              </div>
            </div>

            {/* 4 Kartu Ringkasan Eksekutif Pimpinan */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Total Permohonan Booking</span>
                <div className="text-3xl font-black text-slate-900 mt-1 font-mono">
                  {Number(stats?.pimpinan?.totalBookings || 0).toLocaleString('id-ID')}
                </div>
                <span className="text-xs text-blue-700 font-bold mt-1 block">
                  {Number(stats?.pimpinan?.activeVisitsCount || 0)} kunjungan aktif / disetujui
                </span>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Total Peserta Kunjungan</span>
                <div className="text-3xl font-black text-slate-900 mt-1 font-mono">
                  {Number(stats?.pimpinan?.totalParticipants || 0).toLocaleString('id-ID')}
                </div>
                <span className="text-xs text-slate-500 font-semibold mt-1 block">
                  Akumulasi siswa aktual & guru pendamping
                </span>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">Kas Riil Diterima BLU</span>
                <div className="text-2xl font-black text-emerald-700 mt-1 font-mono">
                  Rp {Number(stats?.grandTotalPendapatan || 0).toLocaleString('id-ID')}
                </div>
                <span className="text-xs text-slate-500 font-semibold mt-1 block">
                  Hanya transaksi terverifikasi & lunas
                </span>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-700">Realisasi vs Estimasi Lokasi</span>
                <div className="text-3xl font-black text-slate-900 mt-1 font-mono">
                  {Number(stats?.pimpinan?.realizationRate || 0)}%
                </div>
                <span className="text-xs text-slate-500 font-semibold mt-1 block">
                  Estimasi: Rp {Number(stats?.pimpinan?.estimatedLocationRevenue || 0).toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            {/* Grafik 1 & 2: Pendapatan Riil Terpisah & Tren Kunjungan Antarperiode */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-emerald-600" />
                    Grafik Pendapatan Riil Terpisah per Periode
                  </h3>
                  <span className="text-xs font-bold text-slate-500">Registrasi vs Lokasi</span>
                </div>
                <div className="space-y-4">
                  {stats?.charts?.revenueTrend?.length > 0 ? (() => {
                    const maxRev = Math.max(...stats.charts.revenueTrend.map(r => r.total), 1);
                    return stats.charts.revenueTrend.map((row) => {
                      const regPct = Math.round((row.registrasi / maxRev) * 100);
                      const lokPct = Math.round((row.lokasi / maxRev) * 100);
                      return (
                        <div key={row.month} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-slate-800 font-mono">{row.month}</span>
                            <span className="text-slate-900 font-mono">
                              Rp {Number(row.total).toLocaleString('id-ID')}
                            </span>
                          </div>
                          <div className="h-3.5 rounded-full bg-slate-100 overflow-hidden flex">
                            <div
                              className="h-full bg-blue-600 transition-all duration-500"
                              style={{ width: `${regPct}%` }}
                              title={`Registrasi Awal: Rp ${Number(row.registrasi).toLocaleString('id-ID')}`}
                            />
                            <div
                              className="h-full bg-emerald-500 transition-all duration-500"
                              style={{ width: `${lokPct}%` }}
                              title={`Pembayaran Lokasi: Rp ${Number(row.lokasi).toLocaleString('id-ID')}`}
                            />
                          </div>
                          <div className="flex items-center justify-between text-xs text-slate-500">
                            <span>Reg: Rp {Number(row.registrasi).toLocaleString('id-ID')}</span>
                            <span>Lokasi: Rp {Number(row.lokasi).toLocaleString('id-ID')}</span>
                          </div>
                        </div>
                      );
                    });
                  })() : (
                    <p className="text-xs text-slate-500 py-6 text-center">Belum ada data pendapatan pada periode ini.</p>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-blue-700" />
                    Tren Kunjungan & Peserta per Periode
                  </h3>
                  <span className="text-xs font-bold text-slate-500">Naik / Turun</span>
                </div>
                <div className="space-y-4">
                  {stats?.charts?.visitTrend?.length > 0 ? (() => {
                    const maxVisits = Math.max(...stats.charts.visitTrend.map(v => v.visits), 1);
                    return stats.charts.visitTrend.map((row) => {
                      const pct = Math.round((row.visits / maxVisits) * 100);
                      const trendBadge = row.statusTrend === 'NAIK'
                        ? 'bg-emerald-100 text-emerald-800'
                        : row.statusTrend === 'TURUN'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-slate-100 text-slate-700';
                      return (
                        <div key={row.month} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-bold">
                            <div className="flex items-center gap-2">
                              <span className="text-slate-800 font-mono">{row.month}</span>
                              <span className={`px-2 py-0.5 rounded-full text-xs font-black ${trendBadge}`}>
                                {row.statusTrend === 'NAIK' ? `+${row.growthPercent}%` : row.statusTrend === 'TURUN' ? `${row.growthPercent}%` : 'Stabil'}
                              </span>
                            </div>
                            <span className="text-slate-900 font-mono">
                              {row.visits} Rombongan ({row.participants} Peserta)
                            </span>
                          </div>
                          <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
                            <div className="h-full bg-blue-700 rounded-full transition-[width] duration-500" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    });
                  })() : (
                    <p className="text-xs text-slate-500 py-6 text-center">Belum ada data tren kunjungan.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Grafik 3 & 4: Diagram Donat Status Pemesanan & Jenjang Pendidikan */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                <h3 className="text-base font-black text-slate-900 mb-4 flex items-center gap-2">
                  <PieChart className="w-5 h-5 text-blue-700" />
                  Distribusi Status Pemesanan
                </h3>
                <SimpleDonutChart
                  data={stats?.charts?.bookingStatusStats || []}
                  labelKey="status"
                  valueKey="count"
                  centerLabel="Booking"
                />
              </div>

              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                <h3 className="text-base font-black text-slate-900 mb-4 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-emerald-700" />
                  Segmentasi Jenjang Pendidikan Pengunjung
                </h3>
                <SimpleDonutChart
                  data={stats?.distribusiJenjang || []}
                  labelKey="educationLevel"
                  valueKey="count"
                  centerLabel="Instansi"
                />
              </div>
            </div>

            {/* Grafik 5 & 6: Perbandingan Paket & Evaluasi Minat Aktivitas */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                <h3 className="text-base font-black text-slate-900 mb-4 flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-600" />
                  Perbandingan Kinerja Paket Edukasi
                </h3>
                <div className="space-y-3">
                  {stats?.charts?.packageStats?.length > 0 ? stats.charts.packageStats.map((pkg, i) => (
                    <div key={pkg.name + i} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-black text-slate-900 block">{pkg.name}</span>
                        <span className="text-xs text-slate-500">
                          {pkg.count} booking • {pkg.participants} siswa terdaftar
                        </span>
                      </div>
                      <span className="text-xs font-mono font-black text-emerald-700 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                        Rp {Number(pkg.revenue || 0).toLocaleString('id-ID')}
                      </span>
                    </div>
                  )) : (
                    <p className="text-xs text-slate-400 py-6 text-center">Belum ada data paket edukasi.</p>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                <h3 className="text-base font-extrabold text-slate-900 mb-4 flex items-center gap-2">
                  <Activity className="w-5 h-5 text-blue-700" />
                  Evaluasi Minat Aktivitas Laboratorium
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-800 block mb-2">
                      Paling Diminati
                    </span>
                    <div className="space-y-2">
                      {(stats?.topActivities || []).slice(0, 4).map((a, idx) => (
                        <div key={a.name + idx} className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-800 truncate pr-2">{a.name}</span>
                          <span className="font-mono font-black text-emerald-700 shrink-0">{a.count}×</span>
                        </div>
                      ))}
                      {(!stats?.topActivities || stats.topActivities.length === 0) && (
                        <span className="text-xs text-slate-400">Belum ada data.</span>
                      )}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-amber-800 block mb-2">
                      Kurang Diminati (Perlu Promosi)
                    </span>
                    <div className="space-y-2">
                      {(stats?.charts?.leastActivities || []).slice(0, 4).map((a, idx) => (
                        <div key={a.name + idx} className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-800 truncate pr-2">{a.name}</span>
                          <span className="font-mono font-black text-amber-800 shrink-0">{a.count}×</span>
                        </div>
                      ))}
                      {(!stats?.charts?.leastActivities || stats.charts.leastActivities.length === 0) && (
                        <span className="text-xs text-slate-400">Belum ada data.</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: REGISTRASI AWAL (MONITORING - APPROVE HANYA ADMIN) */}
        {/* ======================================================== */}
        {activeTab === 'registrasi' && (
          <div className="space-y-6">

            <div className="bg-blue-50 border border-blue-200 p-4 rounded-2xl flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
              <p className="text-xs text-blue-900 leading-relaxed">
                <strong>Monitoring Registrasi Awal:</strong> Persetujuan atau penolakan bukti transfer registrasi awal (Rp 100.000) dilakukan khusus oleh <strong>Admin</strong>. Keuangan dan Pimpinan dapat memantau status pembayaran, memeriksa bukti transfer, serta mencetak <strong>Invoice 1</strong>.
              </p>
            </div>

            {/* Filter Bar & Search */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Status:</span>
                <select
                  value={regFilterStatus}
                  onChange={(e) => setRegFilterStatus(e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 focus-visible:ring-2 focus-visible:ring-blue-500"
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
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus-visible:ring-2 focus-visible:ring-blue-500 focus:border-blue-600"
                />
              </div>
            </div>

            {/* Table Registrasi Awal */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-700 font-extrabold uppercase tracking-wider border-b border-slate-200 text-xs">
                    <tr>
                      <th className="py-3.5 px-4">No. Invoice & Booking</th>
                      <th className="py-3.5 px-4">Sekolah / Instansi</th>
                      <th className="py-3.5 px-4">Tgl Kunjungan</th>
                      <th className="py-3.5 px-4">Biaya Registrasi</th>
                      <th className="py-3.5 px-4">Bukti Transfer</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-center">Dokumen</th>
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
                              <span className="font-mono text-xs text-slate-400 block">
                                {booking.bookingCode}
                              </span>
                            </td>

                            <td className="py-3.5 px-4">
                              <span className="font-bold text-slate-900 block">{booking.schoolName}</span>
                              <span className="text-xs text-slate-500">PIC: {booking.visitorName}</span>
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
                                  className="px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-bold border border-blue-200 flex items-center gap-1 cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Lihat Bukti</span>
                                </button>
                              ) : (
                                <span className="text-slate-400 text-xs italic">Belum diunggah</span>
                              )}
                            </td>

                            <td className="py-3.5 px-4">
                              <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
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
                                <button
                                  type="button"
                                  onClick={() => handleOpenInvoice(booking.id, 'registrasi')}
                                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold transition-colors border border-slate-300 flex items-center gap-1 cursor-pointer"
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
          <div className="space-y-6">
            
            {/* Header Instruction Banner */}
            <div className="bg-blue-50 border border-blue-200 p-5 rounded-2xl flex items-start gap-4">
              <ShieldCheck className="w-6 h-6 text-blue-700 shrink-0 mt-0.5" />
              <div className="text-xs text-blue-900 leading-relaxed">
                <h4 className="font-black text-sm uppercase tracking-wider mb-1">Monitoring Pembayaran Peserta di Lokasi</h4>
                <p>
                  Pencatatan dan pelunasan pembayaran peserta di lokasi dilakukan khusus oleh <strong>Admin</strong> berdasarkan jumlah siswa aktual yang hadir (guru &amp; pendamping <strong>GRATIS</strong>). Keuangan dan Pimpinan dapat memantau status pelunasan serta mencetak <strong>Invoice Lokasi</strong>.
                </p>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Status Pembayaran Lokasi:</span>
                <select
                  value={lokFilterStatus}
                  onChange={(e) => setLokFilterStatus(e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 focus-visible:ring-2 focus-visible:ring-blue-500"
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
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus-visible:ring-2 focus-visible:ring-blue-500 focus:border-blue-600"
                />
              </div>
            </div>

            {/* Table Pembayaran Lokasi */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-700 font-extrabold uppercase tracking-wider border-b border-slate-200 text-xs">
                    <tr>
                      <th className="py-3.5 px-4">No. Invoice Lokasi</th>
                      <th className="py-3.5 px-4">Sekolah / Instansi</th>
                      <th className="py-3.5 px-4">Tgl Kunjungan</th>
                      <th className="py-3.5 px-4">Peserta Aktual</th>
                      <th className="py-3.5 px-4">Pendamping (Gratis)</th>
                      <th className="py-3.5 px-4">Total Biaya Lokasi</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-center">Dokumen</th>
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
                        const unitPrice = Number(booking.actualPricePerStudent || booking.packagePrice || 35000);
                        const totalLokasi = booking.locationPaymentTotal || (actualStudents * unitPrice);

                        return (
                          <tr key={booking.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3.5 px-4">
                              <span className="font-mono font-bold text-emerald-700 block text-xs">
                                {booking.locationInvoiceNo || (isPaid ? `INV-LOK-${booking.bookingCode}` : '-')}
                              </span>
                              <span className="font-mono text-xs text-slate-400 block">
                                {booking.bookingCode}
                              </span>
                            </td>

                            <td className="py-3.5 px-4">
                              <span className="font-bold text-slate-900 block">{booking.schoolName}</span>
                              <span className="text-xs text-slate-500">Paket: {booking.packageName}</span>
                            </td>

                            <td className="py-3.5 px-4 font-bold text-slate-700">
                              {booking.visitDate}
                            </td>

                            <td className="py-3.5 px-4">
                              <span className="font-bold text-slate-900">{actualStudents} Anak</span>
                              <span className="text-xs text-slate-500 block">(@ Rp {unitPrice.toLocaleString('id-ID')})</span>
                            </td>

                            <td className="py-3.5 px-4">
                              <span className="font-bold text-emerald-700">{actualTeachers} Guru</span>
                              <span className="text-xs text-emerald-600 block">(Rp 0 / Gratis)</span>
                            </td>

                            <td className="py-3.5 px-4 font-mono font-black text-slate-900 text-sm">
                              Rp {Number(totalLokasi).toLocaleString('id-ID')}
                            </td>

                            <td className="py-3.5 px-4">
                              <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                                isPaid ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-amber-100 text-amber-800 border border-amber-200'
                              }`}>
                                {isPaid ? 'Lunas' : 'Belum Lunas'}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                {isPaid ? (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenInvoice(booking.id, 'lokasi')}
                                    className="min-h-[38px] px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                                  >
                                    <Printer className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    <span>Invoice Lokasi</span>
                                  </button>
                                ) : (
                                  <span className="text-xs font-semibold text-slate-500">
                                    Menunggu Pencatatan Admin
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    {lokasiList.length === 0 && (
                      <tr>
                        <td colSpan="8" className="py-8 text-center text-slate-600">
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
          <div className="space-y-6">
            
            {/* Header Action Bar */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-black text-slate-900">Rekapitulasi Laporan Keuangan</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Laporan pembukuan seluruh transaksi resmi Kunjungan Edukasi BLU Polinela.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="min-h-[44px] px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>Ekspor CSV / Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[44px] px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak Rekapitulasi</span>
                </button>
              </div>
            </div>

            {/* Grafik Ringkas Tren Transaksi per Periode (Sesuai Subbab 4.3.3 poin 5) */}
            {stats?.charts?.revenueTrend?.length > 0 && (
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm print:shadow-none">
                <h4 className="text-sm font-black text-slate-900 mb-3 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-blue-700" />
                  Grafik Tren Transaksi & Penerimaan per Periode
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {stats.charts.revenueTrend.map((row) => (
                    <div key={row.month} className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="font-mono text-slate-700">{row.month}</span>
                        <span className="text-blue-700">{row.visits} Transaksi</span>
                      </div>
                      <div className="text-sm font-mono font-black text-slate-900 mt-1">
                        Rp {Number(row.total).toLocaleString('id-ID')}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Reg: Rp {Number(row.registrasi).toLocaleString('id-ID')} • Lok: Rp {Number(row.lokasi).toLocaleString('id-ID')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Report Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden print:border-none print:shadow-none">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-800 text-white font-extrabold uppercase tracking-wider text-xs">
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
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                            Registrasi Awal
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center">Rombongan</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold">Rp 100.000</td>
                        <td className="py-2.5 px-3 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                            b.registrationPaymentStatus === 'VERIFIED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {b.registrationPaymentStatus === 'VERIFIED' ? 'TERVERIFIKASI' : 'BELUM'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">{b.registrationVerifiedByName || '-'}</td>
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
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                            Peserta Lokasi
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center">{b.actualStudentCount} Anak</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-800">
                          Rp {Number(b.locationPaymentTotal).toLocaleString('id-ID')}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                            LUNAS
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">{b.locationRecordedByName || '-'}</td>
                      </tr>
                    ))}
                    {registrasiList.length === 0 && lokasiList.filter(b => b.locationPaymentStatus === 'PAID').length === 0 && (
                      <tr>
                        <td colSpan="10" className="py-8 text-center text-slate-500">
                          Belum ada transaksi keuangan pada periode ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="border-t-2 border-slate-800 bg-slate-50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-700">
                  Grand Total Pendapatan Diterima
                </span>
                <span className="font-mono text-lg sm:text-xl font-black text-blue-800">
                  Rp {Number(stats?.grandTotalPendapatan || 0).toLocaleString('id-ID')}
                </span>
              </div>
            </div>

          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 5: PENGGUNA TERDAFTAR (KELOLA AKUN UNTUK PIMPINAN)   */}
        {/* ======================================================== */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                    Daftar Pengguna Terdaftar ({usersList.length})
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {canManageUsers
                      ? 'Kelola akun pengunjung dan staff (tambah akun, edit data/role, aktifkan/nonaktifkan, atau hapus akun).'
                      : 'Data seluruh akun pengunjung dan staff yang terdaftar pada sistem (mode baca).'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      aria-label="Cari pengguna terdaftar"
                      placeholder="Cari nama, email, instansi, role..."
                      value={userSearchQuery}
                      onChange={(e) => setUserSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus-visible:ring-2 focus-visible:ring-blue-500 focus:border-blue-600"
                    />
                  </div>
                  {canManageUsers && (
                    <button
                      type="button"
                      onClick={handleOpenCreateUser}
                      className="min-h-[38px] px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah Akun</span>
                    </button>
                  )}
                </div>
              </div>

              {usersError && (
                <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{usersError}</span>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-700 font-extrabold uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Nama</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Telepon</th>
                      <th className="py-3 px-4">Instansi / Unit</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      {canManageUsers && <th className="py-3 px-4 text-right">Aksi Kelola</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {usersList
                      .filter((u) => {
                        if (!userSearchQuery.trim()) return true;
                        const q = userSearchQuery.toLowerCase();
                        return (
                          (u.name && u.name.toLowerCase().includes(q)) ||
                          (u.email && u.email.toLowerCase().includes(q)) ||
                          (u.institutionName && u.institutionName.toLowerCase().includes(q)) ||
                          (u.role && u.role.toLowerCase().includes(q))
                        );
                      })
                      .map((u) => {
                        const isSelf = Number(u.id) === Number(user?.id);
                        const isBusy = busyUserId === u.id;
                        return (
                          <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3 px-4 font-bold text-slate-900">{u.name}</td>
                            <td className="py-3 px-4 text-slate-700">{u.email}</td>
                            <td className="py-3 px-4 text-slate-700">{u.phone || '-'}</td>
                            <td className="py-3 px-4 text-slate-700">{u.institutionName || '-'}</td>
                            <td className="py-3 px-4">
                              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-blue-50 text-blue-800 border border-blue-200">
                                {u.role}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                u.isActive !== false
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}>
                                {u.isActive !== false ? 'Aktif' : 'Nonaktif'}
                              </span>
                            </td>
                            {canManageUsers && (
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                {isSelf ? (
                                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                                    Akun Anda
                                  </span>
                                ) : (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => handleOpenEditUser(u)}
                                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                                    >
                                      <Edit3 className="w-3.5 h-3.5 text-blue-700" />
                                      <span>Edit</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => handleToggleUserStatus(u)}
                                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors disabled:opacity-50 ${
                                        u.isActive !== false
                                          ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
                                      }`}
                                    >
                                      {u.isActive !== false ? 'Nonaktifkan' : 'Aktifkan'}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      aria-label={`Hapus akun ${u.name}`}
                                      onClick={() => handleDeleteUser(u)}
                                      className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                                      title="Hapus Akun"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    {usersList.length === 0 && (
                      <tr>
                        <td colSpan={canManageUsers ? 7 : 6} className="py-8 text-center text-slate-500">
                          Belum ada data pengguna terdaftar.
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
        {/* TAB 6: PROFIL KEUANGAN & PIMPINAN                        */}
        {/* ======================================================== */}
        {activeTab === 'profile' && (
          <div className="space-y-6 max-w-5xl">
            <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center gap-5">
              <div className="w-16 h-16 rounded-2xl bg-blue-700 text-white font-extrabold text-2xl flex items-center justify-center shrink-0">
                {user?.name ? user.name.charAt(0).toUpperCase() : 'K'}
              </div>
              <div className="text-center sm:text-left min-w-0">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h2 className="text-xl font-extrabold text-slate-900 truncate">{user?.name || 'Staff Keuangan'}</h2>
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-800 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                    {user?.role === 'pimpinan' ? 'Pimpinan UPB' : user?.role === 'admin' ? 'Administrator' : 'Keuangan UPB'}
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
              <section className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="mb-5 pb-4 border-b border-slate-200">
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <UserIcon className="w-5 h-5 text-blue-700" />
                    Informasi Profil
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Perbarui nama, nomor kontak, dan unit kerja akun Anda.
                  </p>
                </div>

                {profileFeedback.message && (
                  <div
                    className={`mb-5 p-3.5 rounded-xl border text-xs sm:text-sm flex items-start gap-2.5 ${
                      profileFeedback.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {profileFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <span>{profileFeedback.message}</span>
                  </div>
                )}

                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div>
                    <label htmlFor="keu-profile-email" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Email Akun
                    </label>
                    <input
                      id="keu-profile-email"
                      type="email"
                      disabled
                      value={user?.email || ''}
                      className="w-full bg-slate-100 border border-slate-200 rounded-xl py-2.5 px-3.5 text-slate-500 text-sm cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label htmlFor="keu-profile-name" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Nama Lengkap *
                    </label>
                    <input
                      id="keu-profile-name"
                      type="text"
                      required
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-slate-900 text-sm focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label htmlFor="keu-profile-phone" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Nomor Telepon / WhatsApp *
                    </label>
                    <input
                      id="keu-profile-phone"
                      type="tel"
                      required
                      placeholder="081234567890"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-slate-900 text-sm focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label htmlFor="keu-profile-unit" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Unit / Instansi
                    </label>
                    <input
                      id="keu-profile-unit"
                      type="text"
                      placeholder="Unit Pengelola Bisnis (UPB) Polinela"
                      value={profileForm.institutionName}
                      onChange={(e) => setProfileForm({ ...profileForm, institutionName: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-slate-900 text-sm focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                    />
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="px-6 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-sm transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      <span>{savingProfile ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                    </button>
                  </div>
                </form>
              </section>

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

                {passwordFeedback.message && (
                  <div
                    className={`mb-5 p-3.5 rounded-xl border text-xs sm:text-sm flex items-start gap-2.5 ${
                      passwordFeedback.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {passwordFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <span>{passwordFeedback.message}</span>
                  </div>
                )}

                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div>
                    <label htmlFor="keu-old-pass" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Kata Sandi Lama *
                    </label>
                    <div className="relative">
                      <input
                        id="keu-old-pass"
                        type={showOldPass ? 'text' : 'password'}
                        required
                        value={passwordForm.oldPassword}
                        onChange={(e) => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })}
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
                    <label htmlFor="keu-new-pass" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Kata Sandi Baru *
                    </label>
                    <div className="relative">
                      <input
                        id="keu-new-pass"
                        type={showNewPass ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={passwordForm.newPassword}
                        onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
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
                    <label htmlFor="keu-confirm-pass" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Konfirmasi Kata Sandi Baru *
                    </label>
                    <div className="relative">
                      <input
                        id="keu-confirm-pass"
                        type={showConfirmPass ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={passwordForm.confirmPassword}
                        onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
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
                      disabled={savingPassword}
                      className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Lock className="w-4 h-4" />
                      <span>{savingPassword ? 'Memperbarui...' : 'Perbarui Kata Sandi'}</span>
                    </button>
                  </div>
                </form>
              </section>
            </div>
          </div>
        )}

      </main>

      {/* ======================================================== */}
      {/* MODAL: PREVIEW BUKTI TRANSFER                            */}
      {/* ======================================================== */}
      {selectedProofUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="proof-modal-title"
          onClick={() => setSelectedProofUrl(null)}
          className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4"
        >
          <div
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-xl w-full p-6 text-slate-900 relative shadow-xl max-h-[92vh] overflow-y-auto overscroll-contain"
          >
            <button
              type="button"
              aria-label="Tutup modal"
              onClick={() => setSelectedProofUrl(null)}
              className="absolute top-3 right-3 inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
            <h3 id="proof-modal-title" className="text-base font-extrabold mb-4 pr-10">Bukti Pembayaran Registrasi Awal</h3>
            <div className="bg-slate-100 rounded-2xl p-4 max-h-[70vh] overflow-y-auto flex items-center justify-center">
              {selectedProofUrl.startsWith('data:application/pdf') ? (
                <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-3 w-full">
                  <FileText className="w-12 h-12 text-blue-700 mx-auto" />
                  <div>
                    <p className="text-sm font-bold text-slate-900">Dokumen Bukti Transfer (PDF)</p>
                    <p className="text-xs text-slate-600 mt-0.5">Klik tombol di bawah untuk mengunduh dan memeriksa dokumen PDF.</p>
                  </div>
                  <a
                    href={selectedProofUrl}
                    download="Bukti-Transfer-Registrasi.pdf"
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-xs transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Unduh Dokumen PDF</span>
                  </a>
                </div>
              ) : (
                <img
                  src={selectedProofUrl.startsWith('http') || selectedProofUrl.startsWith('data:') ? selectedProofUrl : `${API_BASE_URL}${selectedProofUrl}`}
                  alt="Bukti Transfer"
                  className="max-h-[65vh] w-auto object-contain rounded-xl"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = 'https://placehold.co/400x300?text=Bukti+Transfer';
                  }}
                />
              )}
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedProofUrl(null)}
                className="min-h-[44px] px-5 py-2 bg-slate-200 text-slate-800 rounded-xl text-xs font-bold hover:bg-slate-300"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: TAMBAH / EDIT AKUN PENGGUNA (PIMPINAN & ADMIN)    */}
      {/* ======================================================== */}
      {userModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="user-modal-title"
          data-lenis-prevent
          onClick={() => setUserModalOpen(false)}
          className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4"
        >
          <div
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-7 text-slate-900 shadow-xl relative max-h-[90vh] overflow-y-auto overscroll-contain"
          >
            <button
              type="button"
              aria-label="Tutup form akun"
              onClick={() => setUserModalOpen(false)}
              className="absolute top-4 right-4 inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>

            <h3 id="user-modal-title" className="text-lg sm:text-xl font-extrabold text-slate-900 mb-1 pr-10">
              {editingUser ? 'Edit Akun Pengguna' : 'Tambah Akun Pengguna Baru'}
            </h3>
            <p className="text-xs text-slate-600 mb-5">
              {editingUser
                ? 'Perbarui data, role, atau reset kata sandi akun pengguna.'
                : 'Buat akun baru untuk Pengunjung, Admin, Keuangan, atau Pimpinan.'}
            </p>

            <form onSubmit={handleSaveUser} className="space-y-4">
              <div>
                <label htmlFor="u-name" className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Nama Lengkap *
                </label>
                <input
                  id="u-name"
                  type="text"
                  required
                  value={userForm.name}
                  onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                />
              </div>

              <div>
                <label htmlFor="u-email" className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Email *
                </label>
                <input
                  id="u-email"
                  type="email"
                  required={!editingUser}
                  disabled={!!editingUser}
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  className={`w-full border rounded-xl py-2.5 px-3.5 text-sm ${
                    editingUser
                      ? 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed'
                      : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500'
                  }`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="u-phone" className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Nomor Telepon
                  </label>
                  <input
                    id="u-phone"
                    type="tel"
                    placeholder="081234567890"
                    value={userForm.phone}
                    onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                  />
                </div>

                <div>
                  <label htmlFor="u-role" className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Role Akun *
                  </label>
                  <select
                    id="u-role"
                    value={userForm.role}
                    onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-sm font-semibold text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <option value="user">Pengunjung (user)</option>
                    <option value="admin">Admin (admin)</option>
                    <option value="keuangan">Keuangan (keuangan)</option>
                    <option value="pimpinan">Pimpinan (pimpinan)</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="u-inst" className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Sekolah / Unit / Instansi
                </label>
                <input
                  id="u-inst"
                  type="text"
                  placeholder="Contoh: UPB Polinela / SDN 1 Bandar Lampung"
                  value={userForm.institutionName}
                  onChange={(e) => setUserForm({ ...userForm, institutionName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                />
              </div>

              <div>
                <label htmlFor="u-pass" className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  {editingUser ? 'Reset Kata Sandi (Opsional, min. 6 karakter)' : 'Kata Sandi (Min. 6 karakter) *'}
                </label>
                <input
                  id="u-pass"
                  type="password"
                  required={!editingUser}
                  minLength={editingUser ? undefined : 6}
                  placeholder={editingUser ? 'Kosongkan jika tidak ingin mengubah sandi' : 'Minimal 6 karakter'}
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="min-h-[40px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingUser}
                  className="min-h-[40px] px-5 py-2 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {savingUser ? 'Menyimpan...' : editingUser ? 'Simpan Perubahan' : 'Tambah Akun'}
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
