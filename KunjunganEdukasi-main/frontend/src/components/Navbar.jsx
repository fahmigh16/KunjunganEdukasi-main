import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Menu, 
  X, 
  BarChart3, 
  ChevronRight, 
  LogOut, 
  LayoutDashboard, 
  CalendarPlus,
  ArrowLeftRight,
  UserCheck,
  Settings,
  ShieldCheck
} from 'lucide-react';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Beranda', href: '/#beranda' },
    { name: 'Tentang', href: '/#tentang' },
    { name: 'Aktivitas', href: '/#aktivitas' },
    { name: 'Galeri', href: '/#galeri' },
    { name: 'Harga', href: '/#harga' },
    { name: 'FAQ', href: '/#faq' },
  ];

  const handleNavClick = (e, href) => {
    setIsOpen(false);
    if (href.startsWith('/#')) {
      const sectionId = href.replace('/', '');
      if (location.pathname === '/') {
        e.preventDefault();
        const targetElement = document.querySelector(sectionId);
        if (targetElement) {
          if (window.__lenis) {
            window.__lenis.scrollTo(targetElement, { offset: -72 });
          } else {
            targetElement.scrollIntoView({ behavior: 'smooth' });
          }
        }
      } else {
        navigate(href);
      }
    }
  };

  const handleBookingClick = () => {
    setIsOpen(false);
    if (!isAuthenticated) {
      navigate('/register');
    } else {
      navigate('/booking');
    }
  };

  const handleLogout = () => {
    const isStaffUser = user?.role === 'admin' || user?.role === 'keuangan' || user?.role === 'pimpinan';
    setIsOpen(false);
    logout();
    navigate(isStaffUser ? '/staff/login' : '/login');
  };

  // Sembunyikan navbar utama pada Admin Panel, Dashboard Keuangan/Pimpinan, Login, Register, dan Staff Login
  if (
    location.pathname.startsWith('/admin') || 
    location.pathname.startsWith('/keuangan') ||
    location.pathname.startsWith('/pimpinan') ||
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname === '/staff/login'
  ) {
    return null;
  }

  return (
    <header 
      className={`fixed top-0 w-full z-50 print:hidden transition-all duration-200 bg-white/95 backdrop-blur-md border-b border-slate-200 ${
        scrolled ? 'shadow-sm' : ''
      }`}
    >
      <nav aria-label="Navigasi utama" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 h-16 sm:h-[72px]">
          
          {/* Logo & Branding */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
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
            <div className="flex flex-col leading-tight">
              <span className="font-extrabold text-sm sm:text-base xl:text-lg tracking-tight text-slate-900 whitespace-nowrap">
                Polinela <span className="text-blue-700">Edukasi</span>
              </span>
              <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
                Unit Pengelola Bisnis BLU
              </span>
            </div>
          </Link>
          
          {/* Desktop Menu */}
          <div className="hidden lg:flex items-center gap-0.5 xl:gap-1">
            {navLinks.map((link) => (
              <a 
                key={link.name}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className="px-2.5 xl:px-3.5 py-2 rounded-lg text-xs xl:text-sm font-semibold text-slate-700 hover:text-blue-700 hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                {link.name}
              </a>
            ))}
          </div>

          {/* Right User State / CTA */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                {isAdmin ? (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors whitespace-nowrap"
                  >
                    <Settings className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Panel Admin</span>
                  </Link>
                ) : null}

                {(user?.role === 'keuangan' || user?.role === 'pimpinan') ? (
                  <Link
                    to="/keuangan"
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-bold transition-colors whitespace-nowrap"
                  >
                    <BarChart3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Keuangan</span>
                  </Link>
                ) : null}

                {user?.role === 'user' ? (
                  <>
                    <Link
                      to="/dashboard"
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-200 rounded-xl text-xs font-bold transition-colors whitespace-nowrap"
                    >
                      <LayoutDashboard className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
                      <span>Dashboard</span>
                    </Link>
                    <Link
                      to="/profile"
                      className="inline-flex items-center gap-1.5 h-9 px-3 bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-200 rounded-xl text-xs font-bold transition-colors whitespace-nowrap"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
                      <span>Profil</span>
                    </Link>
                  </>
                ) : null}

                {user?.role === 'user' && (
                  <button
                    type="button"
                    onClick={handleBookingClick}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors whitespace-nowrap"
                  >
                    <CalendarPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Buat Booking</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  title="Keluar"
                  aria-label="Keluar dari akun"
                  className="inline-flex items-center justify-center h-9 w-9 text-slate-600 hover:text-rose-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors shrink-0"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/staff/login"
                  className="inline-flex items-center gap-1.5 h-9 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors whitespace-nowrap"
                  title="Portal Login Khusus Staff Polinela (Admin & Keuangan)"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>Login Staff</span>
                </Link>

                <Link
                  to="/login"
                  className="inline-flex items-center h-9 px-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-xl text-xs font-bold transition-colors whitespace-nowrap"
                >
                  Masuk
                </Link>

                <button
                  type="button"
                  onClick={handleBookingClick}
                  className="inline-flex items-center gap-1 h-9 px-3.5 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors whitespace-nowrap"
                >
                  <span>Booking Sekarang</span>
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {/* Mobile Hamburger Button */}
          <div className="flex items-center lg:hidden">
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] p-2 rounded-xl text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors border border-slate-200"
              aria-label="Buka atau tutup menu navigasi"
              aria-expanded={isOpen}
            >
              {isOpen ? <X className="h-6 w-6 text-blue-700" aria-hidden="true" /> : <Menu className="h-6 w-6 text-slate-800" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Dropdown */}
      {isOpen && (
        <div className="lg:hidden absolute top-full left-0 w-full bg-white border-t border-slate-200 shadow-lg overflow-hidden">
          <div className="px-4 py-6 space-y-2">
            {navLinks.map((link) => (
              <a 
                key={link.name}
                href={link.href} 
                onClick={(e) => handleNavClick(e, link.href)}
                className="flex items-center min-h-[44px] px-4 py-2.5 rounded-xl font-bold text-slate-700 hover:bg-slate-100 hover:text-blue-700 transition-colors"
              >
                {link.name}
              </a>
            ))}

            <div className="pt-4 border-t border-slate-100 space-y-2">
              {isAuthenticated ? (
                <>
                  {isAdmin && (
                    <Link 
                      to="/admin" 
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-2 min-h-[44px] px-4 py-2.5 bg-slate-100 border border-slate-300 text-slate-800 rounded-xl font-bold"
                    >
                      <Settings className="w-5 h-5" aria-hidden="true" /> Panel Admin
                    </Link>
                  )}
                  {(user?.role === 'keuangan' || user?.role === 'pimpinan') && (
                    <Link 
                      to="/keuangan" 
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-2 min-h-[44px] px-4 py-2.5 bg-blue-50 border border-blue-200 text-blue-900 rounded-xl font-bold"
                    >
                      <BarChart3 className="w-5 h-5" aria-hidden="true" /> Dashboard Keuangan
                    </Link>
                  )}
                  {user?.role === 'user' && (
                    <>
                      <Link 
                        to="/dashboard" 
                        onClick={() => setIsOpen(false)}
                        className="flex items-center gap-2 min-h-[44px] px-4 py-2.5 bg-blue-50 text-blue-900 border border-blue-200 rounded-xl font-bold"
                      >
                        <LayoutDashboard className="w-5 h-5 text-blue-700" aria-hidden="true" /> Dashboard Saya
                      </Link>
                      <Link 
                        to="/profile" 
                        onClick={() => setIsOpen(false)}
                        className="flex items-center gap-2 min-h-[44px] px-4 py-2.5 bg-slate-100 text-slate-900 border border-slate-200 rounded-xl font-bold"
                      >
                        <UserCheck className="w-5 h-5 text-blue-700" aria-hidden="true" /> Profil Saya
                      </Link>
                    </>
                  )}
                  {user?.role === 'user' && (
                    <button 
                      type="button"
                      onClick={() => { setIsOpen(false); handleBookingClick(); }}
                      className="flex items-center justify-center gap-2 w-full min-h-[44px] text-center bg-blue-700 hover:bg-blue-800 text-white px-4 py-3 rounded-xl font-bold transition-colors"
                    >
                      <span>Buat Booking Baru</span>
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                  <button 
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-2 min-h-[44px] px-4 py-2.5 text-rose-700 w-full font-bold"
                  >
                    <LogOut className="w-5 h-5" aria-hidden="true" /> Keluar (Logout)
                  </button>
                </>
              ) : (
                <div className="space-y-2 pt-2">
                  <Link 
                    to="/staff/login" 
                    onClick={() => setIsOpen(false)}
                    className="flex items-center justify-center gap-2 min-h-[44px] py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-sm transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                    <span>Login Staff (Admin &amp; Keuangan)</span>
                  </Link>

                  <Link 
                    to="/login" 
                    onClick={() => setIsOpen(false)}
                    className="flex items-center justify-center min-h-[44px] py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-sm border border-slate-200 transition-colors"
                  >
                    Masuk / Daftar Akun
                  </Link>

                  <button 
                    type="button"
                    onClick={handleBookingClick}
                    className="flex items-center justify-center gap-2 w-full min-h-[44px] text-center bg-blue-700 hover:bg-blue-800 text-white px-4 py-3 rounded-xl font-bold transition-colors"
                  >
                    <span>Booking Sekarang</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
