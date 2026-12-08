import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { motion } from 'framer-motion';
import {
  User,
  Building2,
  Calendar,
  Users,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  AlertCircle,
  BookOpen,
  FileCheck,
  Check,
  RefreshCw
} from 'lucide-react';

const BookingWizard = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Step state (1 to 6)
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedBooking, setSubmittedBooking] = useState(null);

  // Available package & activities
  const [packages, setPackages] = useState([]);
  const [activities, setActivities] = useState([]);

  // Form State
  const [formData, setFormData] = useState({
    // Step 1: Pemesan
    visitorName: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    whatsapp: user?.phone || '',
    picPosition: 'Guru',

    // Step 2: Sekolah/Instansi
    schoolName: user?.institutionName || '',
    schoolOrigin: '',
    educationLevel: 'SD',
    schoolAddress: '',
    city: '',
    province: 'Lampung',
    teacherName: '',
    teacherPhone: '',

    // Step 3: Kunjungan
    visitDate: '',
    visitTimeSlot: 'Pagi (08:30 - 11:30 WIB)',
    studentCount: 30,
    teacherCount: 2,

    // Step 4: Paket & Aktivitas
    packageId: '',
    alternativePackage1Name: '',
    alternativePackage2Name: '',
    selectedActivities: [],
    notes: '',

    // Step 5: Confirmation
    confirmCorrect: false
  });

  // Fetch initial packages and activities from database
  const fetchWizardData = useCallback(async () => {
    setLoadingData(true);
    setFetchError('');
    try {
      const [pkgRes, actRes] = await Promise.all([
        api.get('/api/packages'),
        api.get('/api/activities')
      ]);

      const pkgs = pkgRes.data || [];
      setPackages(pkgs);
      setActivities(actRes.data || []);

      if (pkgs.length > 0) {
        setFormData(prev => ({ ...prev, packageId: prev.packageId || pkgs[0].id }));
      } else {
        setFetchError('Belum ada paket kunjungan aktif yang tersedia saat ini.');
      }
    } catch (err) {
      console.error('Error fetching wizard data:', err);
      setFetchError('Gagal memuat data paket dan aktivitas dari server. Periksa koneksi Anda lalu coba lagi.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    fetchWizardData();
  }, [fetchWizardData]);

  // Update defaults when user object updates
  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        visitorName: prev.visitorName || user.name,
        email: prev.email || user.email,
        phone: prev.phone || user.phone || '',
        whatsapp: prev.whatsapp || user.phone || '',
        schoolName: prev.schoolName || user.institutionName || ''
      }));
    }
  }, [user]);

  // Today string for min date picker
  const todayStr = new Date().toISOString().slice(0, 10);

  const selectedPackage = packages.find(p => p.id === parseInt(formData.packageId, 10)) || {
    name: 'PAKET EDUKASI',
    price: 35000,
    visitCount: 2
  };

  const activeActivities = activities.filter(a => a.isAvailable !== false && a.isActive !== false);

  const studentCountNum = parseInt(formData.studentCount, 10) || 0;
  const teacherCountNum = parseInt(formData.teacherCount, 10) || 0;
  const totalVisitors = studentCountNum + teacherCountNum;
  const totalEstimatedCost = studentCountNum * parseFloat(selectedPackage.price || 35000);

  const handleActivityToggle = (act) => {
    const actName = act.name;
    let current = [...formData.selectedActivities];

    // Always allow unselecting
    if (current.includes(actName)) {
      current = current.filter(a => a !== actName);
      setErrorMsg('');
    } else {
      // Prevent selection if activity is unavailable or inactive
      if (act.isAvailable === false || act.isActive === false) {
        setErrorMsg(`Kegiatan ${act.name} sedang dinonaktifkan oleh pengelola dan tidak dapat dipilih untuk pemesanan baru.`);
        return;
      }
      if (current.length >= 2) {
        setErrorMsg('Anda hanya dapat memilih tepat 2 kegiatan. Batalkan salah satu pilihan terlebih dahulu.');
        return;
      }
      setErrorMsg('');
      current.push(actName);
    }

    // Clear alternative if it now collides with newly selected primary activities
    setFormData(prev => ({
      ...prev,
      selectedActivities: current,
      alternativePackage1Name: current.includes(prev.alternativePackage1Name) ? '' : prev.alternativePackage1Name,
      alternativePackage2Name: current.includes(prev.alternativePackage2Name) ? '' : prev.alternativePackage2Name
    }));
  };

  // Step Validation
  const validateStep = () => {
    setErrorMsg('');
    if (step === 1) {
      if (!formData.visitorName.trim() || !formData.email.trim() || !formData.phone.trim()) {
        setErrorMsg('Mohon isi nama lengkap, email, dan nomor telepon pemesan.');
        return false;
      }
    } else if (step === 2) {
      if (!formData.schoolName.trim() || !formData.city.trim()) {
        setErrorMsg('Mohon isi nama sekolah/instansi dan kota/kabupaten.');
        return false;
      }
    } else if (step === 3) {
      if (!formData.visitDate) {
        setErrorMsg('Mohon pilih tanggal kunjungan.');
        return false;
      }
      if (studentCountNum < 20) {
        setErrorMsg('Jumlah siswa minimal adalah 20 anak.');
        return false;
      }
      if (teacherCountNum < 0) {
        setErrorMsg('Jumlah guru/pendamping tidak boleh negatif.');
        return false;
      }
    } else if (step === 4) {
      if (!formData.packageId) {
        setErrorMsg('Data paket belum dimuat. Silakan muat ulang data paket terlebih dahulu.');
        return false;
      }
      if (formData.selectedActivities.length !== 2) {
        setErrorMsg('Anda wajib memilih tepat 2 aktivitas kunjungan edukasi.');
        return false;
      }
      if (formData.alternativePackage1Name && formData.selectedActivities.includes(formData.alternativePackage1Name)) {
        setErrorMsg('Alternatif aktivitas 1 tidak boleh sama dengan aktivitas utama.');
        return false;
      }
      if (formData.alternativePackage2Name && formData.selectedActivities.includes(formData.alternativePackage2Name)) {
        setErrorMsg('Alternatif aktivitas 2 tidak boleh sama dengan aktivitas utama.');
        return false;
      }
      if (formData.alternativePackage1Name && formData.alternativePackage1Name === formData.alternativePackage2Name) {
        setErrorMsg('Alternatif aktivitas 1 dan 2 tidak boleh sama.');
        return false;
      }
    } else if (step === 5) {
      if (!formData.confirmCorrect) {
        setErrorMsg('Anda wajib mencentang persetujuan data booking.');
        return false;
      }
    }
    return true;
  };

  const nextStep = () => {
    if (validateStep()) {
      setStep(prev => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const prevStep = () => {
    setErrorMsg('');
    setStep(prev => prev - 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitBooking = async () => {
    if (!validateStep()) return;

    setLoading(true);
    setErrorMsg('');

    try {
      const response = await api.post('/api/bookings', {
        visitorName: formData.visitorName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        whatsapp: formData.whatsapp.trim() || formData.phone.trim(),
        picPosition: formData.picPosition,
        schoolName: formData.schoolName.trim(),
        schoolOrigin: formData.schoolOrigin.trim(),
        educationLevel: formData.educationLevel,
        schoolAddress: formData.schoolAddress.trim(),
        city: formData.city.trim(),
        province: formData.province.trim(),
        teacherName: formData.teacherName.trim(),
        teacherPhone: formData.teacherPhone.trim(),
        visitDate: formData.visitDate,
        visitTimeSlot: formData.visitTimeSlot,
        studentCount: studentCountNum,
        teacherCount: teacherCountNum,
        packageId: formData.packageId,
        alternativePackage1Id: null,
        alternativePackage2Id: null,
        alternativePackage1Name: formData.alternativePackage1Name || null,
        alternativePackage2Name: formData.alternativePackage2Name || null,
        selectedActivities: formData.selectedActivities,
        notes: formData.notes.trim()
      });

      setSubmittedBooking(response.data.booking);
      setStep(6);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const msg = err.response?.data?.message || 'Gagal mengirim reservasi booking.';
      setErrorMsg(msg);
      if (msg.toLowerCase().includes('tidak tersedia')) {
        setStep(4);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="booking-wizard-page min-h-screen text-white/95 pt-32 pb-20 flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 z-0 pointer-events-none">
          <video src="/vidio-bg.mp4" autoPlay muted loop playsInline className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-slate-950/55"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-slate-950/40"></div>
        </div>
        <div className="relative z-10 bg-slate-900/75 backdrop-blur-xl p-8 rounded-2xl border border-white/20 max-w-md text-center shadow-lg text-white">
          <AlertCircle className="w-14 h-14 text-blue-300 mx-auto mb-4" />
          <h2 className="text-2xl font-extrabold text-white mb-2">Login Diperlukan</h2>
          <p className="text-slate-200 text-sm mb-6 font-normal">
            Anda harus masuk ke akun terlebih dahulu untuk melakukan reservasi kunjungan edukasi.
          </p>
          <div className="flex gap-3">
            <Link
              to="/login"
              className="flex-1 py-3 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl transition-colors text-sm"
            >
              Masuk
            </Link>
            <Link
              to="/register"
              className="flex-1 py-3 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl border border-white/25 transition-colors text-sm"
            >
              Daftar
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="booking-wizard-page min-h-screen text-white/95 pt-28 pb-20 font-sans selection:bg-blue-600 selection:text-white relative overflow-hidden">
      <div className="absolute inset-0 z-0 pointer-events-none">
        <video src="/vidio-bg.mp4" autoPlay muted loop playsInline className="w-full h-full object-cover object-center" />
        <div className="absolute inset-0 bg-slate-950/55"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-slate-950/40"></div>
      </div>

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Wizard Header Progress Bar */}
        <div className="mb-10">
          <div className="text-center mb-6">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-100 bg-blue-900/70 border border-blue-400/40 px-4 py-1.5 rounded-full">
              Reservasi Resmi
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white mt-3">
              Form Booking Kunjungan Edukasi
            </h1>
            <p className="text-slate-200 text-xs sm:text-sm mt-1">
              Unit Pengelola Bisnis (UPB) Politeknik Negeri Lampung
            </p>
          </div>

          {/* Progress Step Circles (Steps 1 to 5) */}
          {step < 6 && (
            <div className="relative mb-10">
              {/* Progress Line */}
              <div className="absolute top-4 left-[10%] right-[10%] h-1 bg-white/25 rounded-full z-0 hidden sm:block"></div>
              <div
                className="absolute top-4 left-[10%] h-1 bg-blue-500 rounded-full z-0 hidden sm:block transition-all duration-500 ease-in-out"
                style={{ width: `${((step - 1) / 4) * 80}%` }}
              ></div>

              {/* Animated Vehicle */}
              <motion.div
                className="absolute top-0 z-10 hidden sm:flex items-center justify-center bg-white border-2 border-blue-600 rounded-full w-9 h-9"
                animate={{ left: `calc(10% + ${((step - 1) / 4) * 80}% - 18px)` }}
                transition={{ type: 'spring', stiffness: 60, damping: 15 }}
              >
                <span className="text-lg" aria-hidden="true">🚍</span>
              </motion.div>

              <div className="relative z-10 grid grid-cols-5 gap-2 text-center text-xs pt-1 sm:pt-0">
                {['Pemesan', 'Sekolah', 'Kunjungan', 'Paket', 'Review'].map((label, idx) => {
                  const stepNum = idx + 1;
                  const isDone = step > stepNum;
                  const isCurrent = step === stepNum;
                  return (
                    <div key={label} className="flex flex-col items-center">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs mb-1.5 transition-colors ${
                          isDone
                            ? 'bg-blue-600 text-white'
                            : isCurrent
                              ? 'bg-blue-600 text-white ring-2 ring-white/80'
                              : 'bg-slate-900/75 border border-white/30 text-slate-300'
                        }`}
                      >
                        {isDone ? <Check className="w-4 h-4 stroke-[3]" /> : stepNum}
                      </div>
                      <span
                        className={`text-xs ${
                          isCurrent
                            ? 'text-white font-bold'
                            : isDone
                              ? 'text-blue-200 font-semibold'
                              : 'text-slate-300'
                        }`}
                      >
                        {label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Data Fetch Error Banner */}
        {fetchError && (
          <div className="mb-6 p-4 rounded-xl bg-rose-950/75 border border-rose-400/50 text-rose-100 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" />
              <span>{fetchError}</span>
            </div>
            <button
              type="button"
              onClick={fetchWizardData}
              className="px-4 py-2 bg-white/15 hover:bg-white/25 text-white font-bold rounded-lg text-xs inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Coba Lagi</span>
            </button>
          </div>
        )}

        {/* Error Alert Message */}
        {errorMsg && (
          <div className="mb-6 p-4 rounded-xl bg-rose-950/75 border border-rose-400/50 text-rose-100 text-xs sm:text-sm flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* ----------------------------------------------------------- */}
        {/* STEP 1: DATA PEMESAN */}
        {/* ----------------------------------------------------------- */}
        {step === 1 && (
          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-slate-900/70 backdrop-blur-lg p-6 sm:p-8 rounded-2xl border border-white/20 shadow-lg"
          >
            <h2 className="text-xl font-bold text-white mb-1 flex items-center gap-2">
              <User className="w-5 h-5 text-blue-300" />
              Langkah 1: Data Pemesan (PIC)
            </h2>
            <p className="text-slate-200 text-xs sm:text-sm mb-6 font-normal">
              Informasi kontak penanggung jawab rombongan kunjungan.
            </p>

            <div className="space-y-4">
              <div>
                <label htmlFor="visitorName" className="block text-xs font-bold text-slate-100 uppercase tracking-wider mb-1.5">
                  Nama Lengkap Pemesan *
                </label>
                <input
                  id="visitorName"
                  type="text"
                  required
                  value={formData.visitorName}
                  onChange={(e) => setFormData({ ...formData, visitorName: e.target.value })}
                  className="w-full bg-white/10 border border-white/25 rounded-xl py-3 px-4 text-white placeholder-slate-300 text-sm focus:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="email" className="block text-xs font-bold text-slate-100 uppercase tracking-wider mb-1.5">
                    Email Akun (Otomatis)
                  </label>
                  <input
                    id="email"
                    type="email"
                    disabled
                    value={formData.email}
                    className="w-full bg-white/15 border border-white/25 rounded-xl py-3 px-4 text-slate-200 text-sm cursor-not-allowed"
                  />
                </div>

                <div>
                  <label htmlFor="picPosition" className="block text-xs font-bold text-slate-100 uppercase tracking-wider mb-1.5">
                    Status / Jabatan Pemesan *
                  </label>
                  <select
                    id="picPosition"
                    value={formData.picPosition}
                    onChange={(e) => setFormData({ ...formData, picPosition: e.target.value })}
                    className="w-full bg-slate-900/90 border border-white/25 rounded-xl py-3 px-4 text-white text-sm focus:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400"
                  >
                    <option className="bg-slate-900 text-white" value="Guru">Guru</option>
                    <option className="bg-slate-900 text-white" value="Kepala Sekolah">Kepala Sekolah</option>
                    <option className="bg-slate-900 text-white" value="Staff Sekolah">Staff / Panitia</option>
                    <option className="bg-slate-900 text-white" value="Orang Tua">Orang Tua Siswa</option>
                    <option className="bg-slate-900 text-white" value="Umum">Umum / Komunitas</option>
                    <option className="bg-slate-900 text-white" value="Lainnya">Lainnya</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="phone" className="block text-xs font-bold text-slate-100 uppercase tracking-wider mb-1.5">
                    Nomor Telepon Seluler *
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    required
                    placeholder="081234567890"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-white/10 border border-white/25 rounded-xl py-3 px-4 text-white placeholder-slate-300 text-sm focus:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400"
                  />
                </div>

                <div>
                  <label htmlFor="whatsapp" className="block text-xs font-bold text-slate-100 uppercase tracking-wider mb-1.5">
                    Nomor WhatsApp (Opsional jika sama)
                  </label>
                  <input
                    id="whatsapp"
                    type="tel"
                    placeholder="081234567890"
                    value={formData.whatsapp}
                    onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                    className="w-full bg-white/10 border border-white/25 rounded-xl py-3 px-4 text-white placeholder-slate-300 text-sm focus:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400"
                  />
                </div>
              </div>
            </div>

            <div className="mt-8 flex justify-end">
              <button
                type="button"
                onClick={nextStep}
                className="px-7 py-3 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-sm transition-colors flex items-center gap-2 cursor-pointer"
              >
                <span>Lanjut ke Data Sekolah</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}

        {/* ----------------------------------------------------------- */}
        {/* STEP 2: DATA SEKOLAH / INSTANSI */}
        {/* ----------------------------------------------------------- */}
        {step === 2 && (
          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-slate-900/70 backdrop-blur-lg p-6 sm:p-8 rounded-2xl border border-white/20 shadow-lg"
          >
            <h2 className="text-xl font-bold text-white mb-1 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-blue-300" />
              Langkah 2: Data Sekolah / Instansi
            </h2>
            <p className="text-slate-200 text-xs sm:text-sm mb-6 font-normal">
              Identitas asal sekolah atau lembaga peserta kunjungan.
            </p>

            <div className="space-y-4">
              <div>
                <label htmlFor="schoolName" className="block text-xs font-bold text-slate-100 uppercase tracking-wider mb-1.5">
                  Nama Sekolah / Instansi *
                </label>
                <input
                  id="schoolName"
                  type="text"
                  required
                  placeholder="Contoh: SD Negeri 1 Bandar Lampung"
                  value={formData.schoolName}
                  onChange={(e) => setFormData({ ...formData, schoolName: e.target.value })}
                  className="w-full bg-white/10 border border-white/25 rounded-xl py-3 px-4 text-white placeholder-slate-300 text-sm focus:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="educationLevel" className="block text-xs font-bold text-slate-100 uppercase tracking-wider mb-1.5">
                    Jenjang Pendidikan *
                  </label>
                  <select
                    id="educationLevel"
                    value={formData.educationLevel}
                    onChange={(e) => setFormData({ ...formData, educationLevel: e.target.value })}
                    className="w-full bg-slate-900/90 border border-white/25 rounded-xl py-3 px-4 text-white text-sm focus:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400"
                  >
                    <option className="bg-slate-900 text-white" value="PAUD">PAUD</option>
                    <option className="bg-slate-900 text-white" value="TK">TK / Raudhatul Athfal</option>
                    <option className="bg-slate-900 text-white" value="SD">SD / MI</option>
                    <option className="bg-slate-900 text-white" value="SMP">SMP / MTs</option>
                    <option className="bg-slate-900 text-white" value="SMA">SMA / MA</option>
                    <option className="bg-slate-900 text-white" value="SMK">SMK</option>
                    <option className="bg-slate-900 text-white" value="Perguruan Tinggi">Perguruan Tinggi</option>
                    <option className="bg-slate-900 text-white" value="Umum">Umum / Komunitas</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="city" className="block text-xs font-bold text-slate-100 uppercase tracking-wider mb-1.5">
                    Kota / Kabupaten *
                  </label>
                  <input
                    id="city"
                    type="text"
                    required
                    placeholder="Contoh: Kota Bandar Lampung"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full bg-white/10 border border-white/25 rounded-xl py-3 px-4 text-white placeholder-slate-300 text-sm focus:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="schoolAddress" className="block text-xs font-bold text-slate-100 uppercase tracking-wider mb-1.5">
                  Alamat Sekolah / Instansi
                </label>
                <textarea
                  id="schoolAddress"
                  rows={2}
                  placeholder="Jl. Pemuda No. 123..."
                  value={formData.schoolAddress}
                  onChange={(e) => setFormData({ ...formData, schoolAddress: e.target.value })}
                  className="w-full bg-white/10 border border-white/25 rounded-xl p-3 text-white placeholder-slate-300 text-sm focus:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400"
                ></textarea>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="teacherName" className="block text-xs font-bold text-slate-100 uppercase tracking-wider mb-1.5">
                    Nama Guru Pendamping
                  </label>
                  <input
                    id="teacherName"
                    type="text"
                    placeholder="Nama Guru Utama"
                    value={formData.teacherName}
                    onChange={(e) => setFormData({ ...formData, teacherName: e.target.value })}
                    className="w-full bg-white/10 border border-white/25 rounded-xl py-3 px-4 text-white placeholder-slate-300 text-sm focus:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400"
                  />
                </div>

                <div>
                  <label htmlFor="teacherPhone" className="block text-xs font-bold text-slate-100 uppercase tracking-wider mb-1.5">
                    No Telepon Guru Pendamping
                  </label>
                  <input
                    id="teacherPhone"
                    type="tel"
                    placeholder="081234567890"
                    value={formData.teacherPhone}
                    onChange={(e) => setFormData({ ...formData, teacherPhone: e.target.value })}
                    className="w-full bg-white/10 border border-white/25 rounded-xl py-3 px-4 text-white placeholder-slate-300 text-sm focus:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400"
                  />
                </div>
              </div>
            </div>

            <div className="mt-8 flex justify-between items-center gap-3">
              <button
                type="button"
                onClick={prevStep}
                className="px-5 py-3 bg-white/10 text-white font-bold rounded-xl text-sm hover:bg-white/20 transition-colors flex items-center gap-2 cursor-pointer border border-white/25"
              >
                <ChevronLeft className="w-4 h-4" /> Kembali
              </button>
              <button
                type="button"
                onClick={nextStep}
                className="px-7 py-3 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-sm transition-colors flex items-center gap-2 cursor-pointer"
              >
                <span>Lanjut ke Data Kunjungan</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}

        {/* ----------------------------------------------------------- */}
        {/* STEP 3: DATA KUNJUNGAN */}
        {/* ----------------------------------------------------------- */}
        {step === 3 && (
          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-slate-900/70 backdrop-blur-lg p-6 sm:p-8 rounded-2xl border border-white/20 shadow-lg"
          >
            <h2 className="text-xl font-bold text-white mb-1 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-300" />
              Langkah 3: Tanggal & Jumlah Peserta Kunjungan
            </h2>
            <p className="text-slate-200 text-xs sm:text-sm mb-6 font-normal">
              Tentukan jadwal dan perkiraan jumlah pengunjung rombongan Anda.
            </p>

            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="visitDate" className="block text-xs font-bold text-slate-100 uppercase tracking-wider mb-1.5">
                    Tanggal Kunjungan (Min. Hari Ini) *
                  </label>
                  <input
                    id="visitDate"
                    type="date"
                    required
                    min={todayStr}
                    value={formData.visitDate}
                    onChange={(e) => setFormData({ ...formData, visitDate: e.target.value })}
                    className="w-full bg-white/10 border border-white/25 rounded-xl py-3 px-4 text-white text-sm focus:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400 [color-scheme:dark]"
                  />
                </div>

                <div>
                  <label htmlFor="visitTimeSlot" className="block text-xs font-bold text-slate-100 uppercase tracking-wider mb-1.5">
                    Waktu / Sesi Kunjungan *
                  </label>
                  <select
                    id="visitTimeSlot"
                    value={formData.visitTimeSlot}
                    onChange={(e) => setFormData({ ...formData, visitTimeSlot: e.target.value })}
                    className="w-full bg-slate-900/90 border border-white/25 rounded-xl py-3 px-4 text-white text-sm focus:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400"
                  >
                    <option className="bg-slate-900 text-white" value="Pagi (08:30 - 11:30 WIB)">Pagi (08:30 - 11:30 WIB)</option>
                    <option className="bg-slate-900 text-white" value="Siang (13:00 - 15:30 WIB)">Siang (13:00 - 15:30 WIB)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="studentCount" className="block text-xs font-bold text-slate-100 uppercase tracking-wider mb-1.5">
                    Jumlah Siswa / Peserta (Min. 20 Anak) *
                  </label>
                  <input
                    id="studentCount"
                    type="number"
                    min={20}
                    value={formData.studentCount}
                    onChange={(e) => setFormData({ ...formData, studentCount: e.target.value })}
                    className="w-full bg-white/10 border border-white/25 rounded-xl py-3 px-4 text-white text-sm focus:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400"
                  />
                </div>

                <div>
                  <label htmlFor="teacherCount" className="block text-xs font-bold text-slate-100 uppercase tracking-wider mb-1.5">
                    Jumlah Guru / Pendamping (Gratis)
                  </label>
                  <input
                    id="teacherCount"
                    type="number"
                    min={0}
                    value={formData.teacherCount}
                    onChange={(e) => setFormData({ ...formData, teacherCount: e.target.value })}
                    className="w-full bg-white/10 border border-white/25 rounded-xl py-3 px-4 text-white text-sm focus:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400"
                  />
                </div>
              </div>

              {/* Total Summary Callout */}
              <div className="p-4 rounded-xl bg-blue-950/75 border border-blue-400/35 flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-blue-200 block font-semibold">Total Seluruh Pengunjung:</span>
                  <span className="text-lg font-extrabold text-white">
                    {totalVisitors} Orang ({studentCountNum} Siswa + {teacherCountNum} Pendamping)
                  </span>
                </div>
                <Users className="w-7 h-7 text-blue-300 shrink-0" />
              </div>
            </div>

            <div className="mt-8 flex justify-between items-center gap-3">
              <button
                type="button"
                onClick={prevStep}
                className="px-5 py-3 bg-white/10 text-white font-bold rounded-xl text-sm hover:bg-white/20 transition-colors flex items-center gap-2 cursor-pointer border border-white/25"
              >
                <ChevronLeft className="w-4 h-4" /> Kembali
              </button>
              <button
                type="button"
                onClick={nextStep}
                className="px-7 py-3 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-sm transition-colors flex items-center gap-2 cursor-pointer"
              >
                <span>Lanjut ke Pilih Paket & Aktivitas</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}

        {/* ----------------------------------------------------------- */}
        {/* STEP 4: PILIH PAKET & AKTIVITAS */}
        {/* ----------------------------------------------------------- */}
        {step === 4 && (
          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-slate-900/70 backdrop-blur-lg p-6 sm:p-8 rounded-2xl border border-white/20 shadow-lg"
          >
            <h2 className="text-xl font-bold text-white mb-1 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-300" />
              Langkah 4: Pilih Paket & Aktivitas Edukasi
            </h2>
            <p className="text-slate-200 text-xs sm:text-sm mb-6 font-normal">
              Pilih tepat 2 aktivitas kunjungan edukasi yang ingin diikuti oleh peserta.
            </p>

            {/* Package Selection (single or multiple active packages) */}
            {packages.length > 1 ? (
              <div className="mb-6">
                <span className="block text-xs font-bold text-slate-100 uppercase tracking-wider mb-2.5">
                  Pilih Paket Kunjungan ({packages.length} Paket Tersedia):
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {packages.map((pkg) => {
                    const isPicked = parseInt(formData.packageId, 10) === pkg.id;
                    return (
                      <button
                        type="button"
                        key={pkg.id}
                        onClick={() => setFormData({ ...formData, packageId: pkg.id })}
                        aria-pressed={isPicked}
                        className={`text-left p-4 rounded-xl border-2 transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                          isPicked
                            ? 'bg-blue-950/80 border-blue-400 ring-2 ring-blue-300/60'
                            : 'bg-white/10 border-white/20 hover:border-blue-400'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-base font-extrabold text-white">{pkg.name}</h3>
                            {isPicked && <Check className="w-4 h-4 text-blue-300 shrink-0" />}
                          </div>
                          {pkg.shortDescription && (
                            <p className="text-xs text-slate-200 mt-1 line-clamp-2">{pkg.shortDescription}</p>
                          )}
                        </div>
                        <div className="pt-2 border-t border-white/15 flex items-baseline justify-between">
                          <span className="text-lg font-extrabold text-blue-200 font-mono">
                            Rp {Number(pkg.price || 35000).toLocaleString('id-ID')}
                          </span>
                          <span className="text-xs text-slate-300">/ anak (min. {pkg.minParticipants || 20} siswa)</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="p-5 rounded-xl bg-blue-950/75 border border-blue-400/35 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-xs uppercase font-bold text-blue-200 tracking-wider">Paket Resmi UPB Polinela</span>
                  <h3 className="text-xl font-extrabold text-white mt-0.5">{selectedPackage.name}</h3>
                  <p className="text-xs text-slate-200 mt-0.5">
                    {selectedPackage.shortDescription || 'Termasuk 2 pilihan aktivitas praktik edukatif di Politeknik Negeri Lampung (minimal 20 siswa).'}
                  </p>
                </div>
                <div className="sm:text-right shrink-0">
                  <span className="text-2xl font-extrabold text-blue-200 font-mono">
                    Rp {Number(selectedPackage.price || 35000).toLocaleString('id-ID')}
                  </span>
                  <span className="text-xs text-slate-300 block font-normal">/ anak (guru gratis)</span>
                </div>
              </div>
            )}

            {/* Select Activities Selection Grid */}
            <div className="mb-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold text-slate-100 uppercase tracking-wider">
                  Pilih Aktivitas ({formData.selectedActivities.length}/2 Dipilih):
                </span>
                <span className={`text-xs font-bold ${formData.selectedActivities.length === 2 ? 'text-emerald-300' : 'text-amber-300'}`}>
                  {formData.selectedActivities.length === 2 ? '✓ 2 Aktivitas Dipilih' : 'Pilih tepat 2 aktivitas'}
                </span>
              </div>

              {loadingData ? (
                <div className="py-10 text-center text-slate-200 text-sm">Memuat daftar aktivitas...</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                  {activities.map((act) => {
                    const isSelected = formData.selectedActivities.includes(act.name);
                    const isUnavailable = act.isAvailable === false || act.isActive === false;

                    return (
                      <button
                        type="button"
                        key={act.id || act.name}
                        onClick={() => handleActivityToggle(act)}
                        disabled={isUnavailable}
                        aria-pressed={isSelected}
                        className={`text-left relative overflow-hidden rounded-2xl border-2 transition-colors flex flex-col p-4 ${
                          isUnavailable
                            ? 'bg-white/5 border-white/10 opacity-55 cursor-not-allowed'
                            : isSelected
                              ? 'bg-blue-700/45 border-blue-400 cursor-pointer ring-2 ring-blue-300/60'
                              : 'bg-white/10 border-white/20 hover:border-blue-400 cursor-pointer'
                        }`}
                      >
                        <h3 className={`text-sm font-bold mb-1 ${isUnavailable ? 'line-through text-slate-400' : 'text-white'}`}>
                          {act.name}
                        </h3>
                        <p className="text-xs text-slate-200 mb-4 line-clamp-2 leading-relaxed flex-1">
                          {act.description || 'Kegiatan praktik edukasi di Politeknik Negeri Lampung.'}
                        </p>

                        <div className="mt-auto pt-3 border-t border-white/15 flex items-center justify-between w-full">
                          {isUnavailable ? (
                            <span className="text-xs font-bold px-2.5 py-0.5 bg-rose-500/20 text-rose-200 border border-rose-400/30 rounded-full">
                              Nonaktif
                            </span>
                          ) : (
                            <span className="text-xs font-bold px-2.5 py-0.5 bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 rounded-full">
                              Aktif
                            </span>
                          )}

                          <div
                            className={`w-7 h-7 rounded-full border flex items-center justify-center ${
                              isSelected ? 'bg-blue-600 border-blue-400 text-white' : 'border-white/35 text-transparent'
                            }`}
                          >
                            <Check className="w-4 h-4 stroke-[3]" />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Preferensi Alternatif Aktivitas */}
            <div className="mb-6 p-5 rounded-xl bg-amber-950/60 border border-amber-400/35">
              <h3 className="text-sm font-bold text-amber-200 mb-1.5 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-300 shrink-0" />
                Preferensi Alternatif Aktivitas (Opsional)
              </h3>
              <p className="text-xs text-amber-100/90 mb-4 leading-relaxed">
                Jika aktivitas utama tidak tersedia pada tanggal kunjungan, pilih maksimal 2 aktivitas pengganti yang dapat digunakan admin.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="altAct1" className="block text-xs font-bold text-amber-100 uppercase tracking-wider mb-1.5">
                    Alternatif Aktivitas 1
                  </label>
                  <select
                    id="altAct1"
                    value={formData.alternativePackage1Name}
                    onChange={(e) => setFormData({ ...formData, alternativePackage1Name: e.target.value })}
                    className="w-full bg-slate-900/90 border border-amber-300/40 rounded-xl py-3 px-4 text-white text-sm focus:border-amber-400 focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    <option className="bg-slate-900 text-white" value="">-- Pilih Alternatif 1 --</option>
                    {activeActivities
                      .filter(a => !formData.selectedActivities.includes(a.name))
                      .map(a => (
                        <option className="bg-slate-900 text-white" key={a.id || a.name} value={a.name}>
                          {a.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="altAct2" className="block text-xs font-bold text-amber-100 uppercase tracking-wider mb-1.5">
                    Alternatif Aktivitas 2
                  </label>
                  <select
                    id="altAct2"
                    value={formData.alternativePackage2Name}
                    onChange={(e) => setFormData({ ...formData, alternativePackage2Name: e.target.value })}
                    className="w-full bg-slate-900/90 border border-amber-300/40 rounded-xl py-3 px-4 text-white text-sm focus:border-amber-400 focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    <option className="bg-slate-900 text-white" value="">-- Pilih Alternatif 2 --</option>
                    {activeActivities
                      .filter(a => !formData.selectedActivities.includes(a.name))
                      .map(a => (
                        <option className="bg-slate-900 text-white" key={a.id || a.name} value={a.name}>
                          {a.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Special Notes Textarea */}
            <div>
              <label htmlFor="notes" className="block text-xs font-bold text-slate-100 uppercase tracking-wider mb-1.5">
                Catatan / Kebutuhan Khusus
              </label>
              <textarea
                id="notes"
                rows={2}
                placeholder="Sampaikan kebutuhan khusus terkait kunjungan Anda..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full bg-white/10 border border-white/25 rounded-xl p-3 text-white placeholder-slate-300 text-sm focus:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400"
              ></textarea>
            </div>

            <div className="mt-8 flex justify-between items-center gap-3">
              <button
                type="button"
                onClick={prevStep}
                className="px-5 py-3 bg-white/10 text-white font-bold rounded-xl text-sm hover:bg-white/20 transition-colors flex items-center gap-2 cursor-pointer border border-white/25"
              >
                <ChevronLeft className="w-4 h-4" /> Kembali
              </button>
              <button
                type="button"
                onClick={nextStep}
                className="px-7 py-3 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-sm transition-colors flex items-center gap-2 cursor-pointer"
              >
                <span>Lanjut ke Review Pesanan</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}

        {/* ----------------------------------------------------------- */}
        {/* STEP 5: REVIEW SEBELUM SUBMIT */}
        {/* ----------------------------------------------------------- */}
        {step === 5 && (
          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-slate-900/75 backdrop-blur-lg p-6 sm:p-8 rounded-2xl border border-white/20 shadow-lg"
          >
            <h2 className="text-xl font-bold text-white mb-1 flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-blue-300" />
              Langkah 5: Periksa Kembali Permintaan Booking
            </h2>
            <p className="text-slate-200 text-xs sm:text-sm mb-6 font-normal">
              Pastikan seluruh data yang Anda masukkan sudah sesuai sebelum dikirim ke admin.
            </p>

            <div className="space-y-4 text-xs sm:text-sm">

              {/* Summary Cards */}
              <div className="bg-white/10 p-4 rounded-xl border border-white/15">
                <p className="font-bold text-blue-200 uppercase tracking-wider text-xs mb-2">Data Pemesan</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-200">
                  <p><strong className="text-white">Nama:</strong> {formData.visitorName}</p>
                  <p><strong className="text-white">Jabatan:</strong> {formData.picPosition}</p>
                  <p><strong className="text-white">Email:</strong> {formData.email}</p>
                  <p><strong className="text-white">Telepon/WA:</strong> {formData.phone}</p>
                </div>
              </div>

              <div className="bg-white/10 p-4 rounded-xl border border-white/15">
                <p className="font-bold text-blue-200 uppercase tracking-wider text-xs mb-2">Data Sekolah / Instansi</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-200">
                  <p><strong className="text-white">Sekolah:</strong> {formData.schoolName}</p>
                  <p><strong className="text-white">Jenjang:</strong> {formData.educationLevel}</p>
                  <p><strong className="text-white">Kota:</strong> {formData.city}</p>
                  <p><strong className="text-white">Guru Utama:</strong> {formData.teacherName || '-'}</p>
                </div>
              </div>

              <div className="bg-white/10 p-4 rounded-xl border border-white/15">
                <p className="font-bold text-blue-200 uppercase tracking-wider text-xs mb-2">Data Kunjungan & Aktivitas</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-200 mb-3">
                  <p><strong className="text-white">Tanggal:</strong> {formData.visitDate}</p>
                  <p><strong className="text-white">Sesi Waktu:</strong> {formData.visitTimeSlot}</p>
                  <p><strong className="text-white">Siswa:</strong> {studentCountNum} Anak</p>
                  <p><strong className="text-white">Pendamping:</strong> {teacherCountNum} Orang (Gratis)</p>
                </div>
                <div>
                  <span className="text-slate-300 block text-xs mb-1.5">Aktivitas Terpilih:</span>
                  <div className="flex flex-wrap gap-2">
                    {formData.selectedActivities.map(a => (
                      <span key={a} className="px-3 py-1 bg-blue-600/35 border border-blue-400/50 text-blue-100 rounded-full font-bold text-xs">
                        ✓ {a}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* DUA TAHAP PEMBAYARAN BOX */}
              <div className="p-5 rounded-xl bg-slate-950/75 border border-blue-400/35 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/15">
                  <div>
                    <span className="text-xs uppercase font-bold text-blue-200 bg-blue-900/70 border border-blue-400/40 px-3 py-1 rounded-full inline-block">
                      Tahap 1: Registrasi Awal (Online)
                    </span>
                    <p className="text-xs text-slate-300 mt-2">Biaya flat per booking rombongan sekolah</p>
                  </div>
                  <div className="sm:text-right">
                    <span className="text-2xl font-extrabold text-white font-mono">
                      Rp 100.000
                    </span>
                    <span className="text-xs text-slate-300 block">Transfer ke Rek BLU Polinela</span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                  <div>
                    <span className="text-xs uppercase font-bold text-emerald-200 bg-emerald-900/60 border border-emerald-400/40 px-3 py-1 rounded-full inline-block">
                      Tahap 2: Pembayaran Peserta (Di Lokasi)
                    </span>
                    <p className="text-xs text-slate-300 mt-2">
                      Estimasi: {studentCountNum} Siswa × Rp {Number(selectedPackage.price || 35000).toLocaleString('id-ID')}
                    </p>
                    <p className="text-xs text-emerald-300 font-semibold mt-0.5">
                      ✓ {teacherCountNum} Guru / Pendamping gratis (Rp 0)
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <span className="text-xl font-extrabold text-emerald-300 font-mono">
                      Rp {totalEstimatedCost.toLocaleString('id-ID')}
                    </span>
                    <span className="text-xs text-slate-300 block">Bayar saat hari kunjungan</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/15 text-slate-200 text-xs leading-relaxed">
                  <strong className="text-white">Ketentuan Pembayaran:</strong> Anda hanya perlu mentransfer <strong className="text-white">Registrasi Awal sebesar Rp 100.000</strong> setelah booking disetujui admin. Pembayaran peserta dilakukan langsung di Politeknik Negeri Lampung berdasarkan kehadiran aktual siswa saat kunjungan.
                </div>
              </div>

              {/* Confirmation Checkbox */}
              <div className="flex items-start gap-3 pt-2">
                <input
                  type="checkbox"
                  id="confirmCorrect"
                  checked={formData.confirmCorrect}
                  onChange={(e) => setFormData({ ...formData, confirmCorrect: e.target.checked })}
                  className="mt-0.5 w-4 h-4 text-blue-600 bg-white/15 border-white/40 rounded focus:ring-blue-500 cursor-pointer shrink-0"
                />
                <label htmlFor="confirmCorrect" className="text-xs sm:text-sm text-slate-100 cursor-pointer leading-relaxed">
                  Saya memastikan data booking yang saya masukkan sudah benar dan siap dikirimkan untuk peninjauan admin.
                </label>
              </div>

            </div>

            <div className="mt-8 flex flex-wrap justify-between items-center gap-3">
              <button
                type="button"
                onClick={prevStep}
                className="px-5 py-3 bg-white/10 text-white font-bold rounded-xl text-sm hover:bg-white/20 transition-colors flex items-center gap-2 cursor-pointer border border-white/25"
              >
                <ChevronLeft className="w-4 h-4" /> Ubah Pesanan
              </button>
              <button
                type="button"
                onClick={handleSubmitBooking}
                disabled={loading || !formData.confirmCorrect}
                className="px-7 py-3 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-sm transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                ) : (
                  <>
                    <span>Kirim Pengajuan Booking</span>
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </motion.div>
        )}

        {/* ----------------------------------------------------------- */}
        {/* STEP 6: BOOKING SUBMITTED SUCCESS PAGE */}
        {/* ----------------------------------------------------------- */}
        {step === 6 && submittedBooking && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-slate-900/85 backdrop-blur-lg p-8 sm:p-10 rounded-2xl border border-blue-400/40 shadow-lg text-center text-white"
          >
            <div className="w-16 h-16 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto mb-5">
              <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
            </div>

            <span className="text-xs uppercase font-bold tracking-wider text-amber-100 bg-amber-900/70 px-4 py-1.5 rounded-full border border-amber-400/40 inline-block">
              Status: Menunggu Persetujuan Admin
            </span>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-4 mb-2">
              Booking Anda Berhasil Dikirim
            </h2>

            <p className="text-slate-200 text-sm max-w-md mx-auto font-normal leading-relaxed mb-6">
              Permintaan Anda sedang diperiksa oleh admin Polinela. <strong className="text-white">Pembayaran registrasi awal baru dapat dilakukan setelah booking disetujui.</strong>
            </p>

            {/* Booking Code Display */}
            <div className="p-5 rounded-xl bg-white/10 border border-white/20 max-w-md mx-auto mb-8">
              <span className="text-xs uppercase font-bold text-slate-300 block mb-1">Kode Booking Unik Anda:</span>
              <span className="text-2xl sm:text-3xl font-mono font-extrabold text-blue-200 tracking-wider">
                {submittedBooking.bookingCode}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="w-full sm:w-auto px-7 py-3 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Pantau Status di Dashboard</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}

      </div>
    </div>
  );
};

export default BookingWizard;
