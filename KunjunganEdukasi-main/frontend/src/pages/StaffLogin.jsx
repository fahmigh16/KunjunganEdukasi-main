import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, LogIn, AlertCircle, ShieldCheck, ArrowLeft, Eye, EyeOff } from 'lucide-react';

const StaffLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const { staffLogin } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    const result = await staffLogin(email, password);
    setLoading(false);

    if (result.success) {
      if (result.user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else if (result.user.role === 'keuangan' || result.user.role === 'pimpinan') {
        navigate('/keuangan', { replace: true });
      } else {
        setErrorMsg('Hak akses tidak valid untuk portal staff.');
      }
    } else {
      setErrorMsg(result.message || 'Email atau kata sandi tidak sesuai.');
    }
  };

  return (
    <div className="min-h-screen w-full relative flex flex-col items-center justify-center p-4 sm:p-6 overflow-x-hidden selection:bg-blue-600 selection:text-white bg-slate-950">
      {/* Video Background */}
      <div className="absolute inset-0 z-0 bg-slate-950 overflow-hidden pointer-events-none">
        <video
          src="/vidio-bg.mp4"
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-slate-950/60" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/60" />
      </div>

      {/* Tombol Kembali */}
      <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-20">
        <Link
          to="/"
          aria-label="Kembali ke Beranda"
          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold border border-white/25 backdrop-blur-md transition-colors"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Beranda</span>
        </Link>
      </div>

      {/* Main Container */}
      <div className="relative z-10 w-full max-w-md my-auto pt-12 sm:pt-0">
        {/* Header Branding - tersusun vertikal rapi di tengah */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="flex items-center justify-center gap-3 mb-4">
            <img
              src="/logo-upb-sm.png"
              alt="Logo UPB Polinela"
              width="44"
              height="44"
              className="h-11 w-auto object-contain"
            />
            <div className="h-7 w-px bg-white/30" aria-hidden="true" />
            <img
              src="/logo-blu-speed-sm.png"
              alt="Logo BLU Speed"
              width="64"
              height="44"
              className="h-11 w-auto object-contain"
            />
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Login Staff Polinela
          </h1>
          <p className="inline-flex items-center gap-1.5 text-slate-200 text-xs sm:text-sm font-medium mt-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <span>Portal Internal Admin &amp; Keuangan UPB</span>
          </p>
        </div>

        {/* Glass Card Form */}
        <div className="bg-slate-900/60 backdrop-blur-xl p-6 sm:p-7 rounded-2xl border border-white/20 shadow-2xl">
          {errorMsg && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-100 text-xs sm:text-sm flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="staff-email"
                className="block text-xs font-bold text-slate-200 mb-1.5"
              >
                Email Staff
              </label>
              <div className="relative">
                <Mail
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/75 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="staff-email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="staff@polinela.ac.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[44px] bg-white/10 border border-white/25 rounded-xl py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-white/65 focus:bg-white/15 focus:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400 transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="staff-password"
                className="block text-xs font-bold text-slate-200 mb-1.5"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <Lock
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/75 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="staff-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  placeholder="Masukkan kata sandi"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[44px] bg-white/10 border border-white/25 rounded-xl py-2.5 pl-10 pr-11 text-sm text-white placeholder-white/65 focus:bg-white/15 focus:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-white/75 hover:text-white transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[44px] py-3 bg-blue-700 hover:bg-blue-600 text-white font-bold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading ? (
                  <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" aria-hidden="true" />
                ) : (
                  <>
                    <LogIn className="w-4 h-4" aria-hidden="true" />
                    <span>Masuk ke Area Staff</span>
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="mt-5 pt-4 border-t border-white/15 text-center text-xs text-slate-300">
            Bukan staff internal?{' '}
            <Link to="/login" className="font-bold text-amber-300 hover:text-amber-200 hover:underline">
              Masuk sebagai Pengunjung
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StaffLogin;
