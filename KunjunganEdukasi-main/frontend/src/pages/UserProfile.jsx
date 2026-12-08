import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useFeedback } from '../context/FeedbackContext';
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  Building2,
  Lock,
  Save,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Calendar
} from 'lucide-react';

const UserProfile = () => {
  const { user, updateProfile, changePassword } = useAuth();
  const { showToast } = useFeedback();

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    institutionName: user?.institutionName || ''
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState({ type: '', message: '' });

  // Password form state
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

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileFeedback({ type: '', message: '' });

    if (!profileForm.name.trim() || !profileForm.phone.trim()) {
      setProfileFeedback({
        type: 'error',
        message: 'Nama lengkap dan nomor telepon wajib diisi.'
      });
      return;
    }

    setSavingProfile(true);
    const result = await updateProfile({
      name: profileForm.name.trim(),
      phone: profileForm.phone.trim(),
      institutionName: profileForm.institutionName.trim()
    });
    setSavingProfile(false);

    if (result.success) {
      setProfileFeedback({
        type: 'success',
        message: result.message || 'Profil berhasil diperbarui.'
      });
      showToast('Profil berhasil diperbarui.', 'success');
    } else {
      setProfileFeedback({
        type: 'error',
        message: result.message || 'Gagal memperbarui profil.'
      });
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordFeedback({ type: '', message: '' });

    if (!passwordForm.oldPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      setPasswordFeedback({
        type: 'error',
        message: 'Mohon lengkapi seluruh kolom kata sandi.'
      });
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setPasswordFeedback({
        type: 'error',
        message: 'Kata sandi baru minimal harus 6 karakter.'
      });
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordFeedback({
        type: 'error',
        message: 'Konfirmasi kata sandi baru tidak cocok.'
      });
      return;
    }

    if (passwordForm.oldPassword === passwordForm.newPassword) {
      setPasswordFeedback({
        type: 'error',
        message: 'Kata sandi baru harus berbeda dari kata sandi lama.'
      });
      return;
    }

    setSavingPassword(true);
    const result = await changePassword(passwordForm.oldPassword, passwordForm.newPassword);
    setSavingPassword(false);

    if (result.success) {
      setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordFeedback({
        type: 'success',
        message: result.message || 'Kata sandi berhasil diperbarui.'
      });
      showToast('Kata sandi berhasil diperbarui.', 'success');
    } else {
      setPasswordFeedback({
        type: 'error',
        message: result.message || 'Gagal memperbarui kata sandi.'
      });
    }
  };

  const joinedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      })
    : null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pt-28 pb-20 font-sans selection:bg-blue-600 selection:text-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Back Link */}
        <div className="mb-6">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 text-slate-600 hover:text-blue-700 text-xs sm:text-sm font-bold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Dashboard</span>
          </Link>
        </div>

        {/* Profile Summary Header */}
        <div className="mb-8 p-6 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-blue-700 text-white font-extrabold text-2xl flex items-center justify-center shrink-0">
            {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="text-center sm:text-left min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 truncate">
                {user?.name || 'Pengunjung'}
              </h1>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-800 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                Pengunjung
              </span>
            </div>
            <p className="text-slate-600 text-xs sm:text-sm mt-1 flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                {user?.email}
              </span>
              {user?.institutionName && (
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  {user.institutionName}
                </span>
              )}
              {joinedDate && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  Bergabung {joinedDate}
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Two Column Grid: Profile Info & Security */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Left: Informasi Profil */}
          <section className="lg:col-span-7 bg-white p-6 sm:p-7 rounded-2xl border border-slate-200 shadow-sm">
            <div className="mb-5 pb-4 border-b border-slate-200">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <User className="w-5 h-5 text-blue-700" />
                Informasi Profil
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Data ini digunakan otomatis sebagai pengisi awal saat Anda membuat pengajuan booking baru.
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

            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div>
                <label htmlFor="profile-email" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Email Akun
                </label>
                <input
                  id="profile-email"
                  type="email"
                  disabled
                  value={user?.email || ''}
                  className="w-full bg-slate-100 border border-slate-200 rounded-xl py-2.5 px-3.5 text-slate-500 text-sm cursor-not-allowed"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Email digunakan sebagai identitas login dan tidak dapat diubah.
                </p>
              </div>

              <div>
                <label htmlFor="profile-name" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Nama Lengkap *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="profile-name"
                    type="text"
                    required
                    placeholder="Nama lengkap penanggung jawab"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 pl-10 pr-3.5 text-slate-900 text-sm focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="profile-phone" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Nomor Telepon / WhatsApp *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="profile-phone"
                    type="tel"
                    required
                    placeholder="081234567890"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 pl-10 pr-3.5 text-slate-900 text-sm focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="profile-institution" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Nama Sekolah / Instansi (Opsional)
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="profile-institution"
                    type="text"
                    placeholder="Contoh: SD Negeri 1 Bandar Lampung"
                    value={profileForm.institutionName}
                    onChange={(e) => setProfileForm({ ...profileForm, institutionName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 pl-10 pr-3.5 text-slate-900 text-sm focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                  />
                </div>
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

          {/* Right: Keamanan Akun (Ganti Kata Sandi) */}
          <section className="lg:col-span-5 bg-white p-6 sm:p-7 rounded-2xl border border-slate-200 shadow-sm">
            <div className="mb-5 pb-4 border-b border-slate-200">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Lock className="w-5 h-5 text-blue-700" />
                Ganti Kata Sandi
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Gunakan minimal 6 karakter agar akun tetap aman.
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

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label htmlFor="old-password" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Kata Sandi Lama *
                </label>
                <div className="relative">
                  <input
                    id="old-password"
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
                <label htmlFor="new-password" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Kata Sandi Baru *
                </label>
                <div className="relative">
                  <input
                    id="new-password"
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
                <label htmlFor="confirm-password" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Konfirmasi Kata Sandi Baru *
                </label>
                <div className="relative">
                  <input
                    id="confirm-password"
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
    </div>
  );
};

export default UserProfile;
