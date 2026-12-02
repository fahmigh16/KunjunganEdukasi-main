import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import { Mail, Lock, LogIn, AlertCircle, ShieldCheck, ArrowLeft } from 'lucide-react';

const StaffLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const { staffLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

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

  const performQuickLogin = async (staffEmail, staffPass) => {
    setEmail(staffEmail);
    setPassword(staffPass);
    setErrorMsg('');
    setLoading(true);

    const result = await staffLogin(staffEmail, staffPass);
    setLoading(false);

    if (result.success) {
      if (result.user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else if (result.user.role === 'keuangan' || result.user.role === 'pimpinan') {
        navigate('/keuangan', { replace: true });
      }
    } else {
      setErrorMsg(result.message || 'Login gagal.');
    }
  };

  return (
    <div className="h-screen max-h-screen w-full relative flex flex-col items-center justify-center p-3 sm:p-4 overflow-hidden selection:bg-blue-600 selection:text-white bg-slate-950">
      
      {/* Video Background */}
      <div className="absolute inset-0 z-0 bg-slate-950 overflow-hidden pointer-events-none">
        <video
          src="/vidio-bg.mp4"
          autoPlay
          muted
          loop
          playsInline
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-slate-950/40"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-slate-950/60"></div>
      </div>

      {/* Tombol Kembali - Ikon Saja */}
      <div className="absolute top-5 left-5 z-20">
        <Link 
          to="/" 
          title="Kembali ke Beranda"
          className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/25 text-white border border-white/25 backdrop-blur-md transition-all shadow-lg hover:scale-110"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
      </div>

      {/* Main Container */}
      <div className="relative z-10 w-full max-w-sm sm:max-w-md my-auto">
        
        {/* Header Branding with Official UPB & BLU Logos */}
        <motion.div 
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="text-center mb-4"
        >
          <div className="inline-flex items-center justify-center gap-2.5 bg-white/15 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/30 mb-3 shadow-lg">
            <img 
              src="/logo-upb.png" 
              alt="Logo UPB Polinela" 
              className="h-8 w-auto object-contain drop-shadow"
            />
            <div className="h-6 w-px bg-white/40"></div>
            <img 
              src="/logo-blu-speed.png" 
              alt="Logo BLU Speed" 
              className="h-8 w-auto object-contain drop-shadow"
            />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/40 text-blue-200 text-xs font-bold mb-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-300" />
            <span>PORTAL KHUSUS STAFF INTERNAL</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white drop-shadow-lg">
            Login Staff Polinela
          </h1>
          <p className="text-white/70 text-xs font-medium mt-0.5">
            Sistem Informasi Kunjungan Edukasi POLINELA
          </p>
        </motion.div>

        {/* Glass Card Form */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.96, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.05 }}
          className="bg-white/10 backdrop-blur-xl p-5 sm:p-6 rounded-2xl border border-white/20 shadow-2xl"
        >
          {errorMsg && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mb-3 p-2.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-100 text-xs flex items-start gap-2 backdrop-blur-sm"
            >
              <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-bold text-white/80 uppercase tracking-wider mb-1.5">
                Email Staff
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50" />
                <input
                  type="email"
                  required
                  placeholder="staff@polinela.ac.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white/10 border border-white/25 rounded-xl py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-white/40 focus:outline-none focus:border-blue-400/80 focus:bg-white/20 focus:ring-2 focus:ring-blue-400/20 transition-all backdrop-blur-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-white/80 uppercase tracking-wider mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white/10 border border-white/25 rounded-xl py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-white/40 focus:outline-none focus:border-blue-400/80 focus:bg-white/20 focus:ring-2 focus:ring-blue-400/20 transition-all backdrop-blur-sm"
                />
              </div>
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold rounded-xl text-sm shadow-lg shadow-blue-700/30 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>Masuk ke Area Staff</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Akses Cepat Akun Staff Uji Coba */}
          <div className="mt-4 pt-3.5 border-t border-white/15">
            <p className="text-[10px] font-bold text-center text-white/40 uppercase tracking-wider mb-2.5">
              Pilihan Akun Staff (Uji Coba):
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => performQuickLogin('admin@polinela.ac.id', 'admin123')}
                className="py-2 bg-white/10 hover:bg-white/20 text-white/90 hover:text-white rounded-lg text-xs font-bold border border-white/20 transition text-center cursor-pointer"
              >
                Admin Polinela
              </button>
              <button
                type="button"
                onClick={() => performQuickLogin('keuangan@polinela.ac.id', 'keuangan123')}
                className="py-2 bg-white/10 hover:bg-white/20 text-white/90 hover:text-white rounded-lg text-xs font-bold border border-white/20 transition text-center cursor-pointer"
              >
                Keuangan Polinela
              </button>
            </div>
          </div>
        </motion.div>

      </div>
    </div>
  );
};

export default StaffLogin;
