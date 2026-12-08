import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import {
  CheckCircle2,
  ArrowRight,
  Clock,
  Users,
  ChevronDown,
  AlertCircle,
  RefreshCw,
  PhoneCall,
  MapPin,
  ExternalLink
} from 'lucide-react';

const formatRupiah = (amount) => {
  const num = Number(amount) || 0;
  return `Rp ${num.toLocaleString('id-ID')}`;
};

const GALLERY_PHOTOS = [
  { src: '/assets/galeri1.jpeg', alt: 'Eksplorasi lapangan bersama siswa di Polinela', tag: 'Kegiatan Lapangan', title: 'Eksplorasi Lapangan Bersama', span: 'featured' },
  { src: '/assets/membuat roti.jpeg', alt: 'Siswa praktik membuat roti di laboratorium pangan', tag: 'Pengolahan Pangan', title: 'Membuat Roti' },
  { src: '/assets/memanen sayur pakcoy.jpeg', alt: 'Siswa memanen sayur pakcoy hidroponik', tag: 'Hidroponik', title: 'Panen Sayur Hidroponik' },
  { src: '/assets/menangkap ikan di kolam.jpeg', alt: 'Kegiatan menangkap ikan di kolam budidaya', tag: 'Perikanan', title: 'Menangkap Ikan' },
  { src: '/assets/membuat sabun.jpeg', alt: 'Praktik membuat sabun dari bahan alami', tag: 'Kreativitas', title: 'Membuat Sabun' },
  { src: '/assets/galeri2.jpeg', alt: 'Kebersamaan rombongan siswa kunjungan edukasi', tag: 'Kebersamaan', title: 'Siswa Kunjungan Polinela' },
  { src: '/assets/panen sayur.jpeg', alt: 'Kegiatan panen sayur di kebun Polinela', tag: 'Pertanian', title: 'Panen Sayur' },
  { src: '/assets/galeri3.jpeg', alt: 'Pembelajaran lapangan bersama pembimbing', tag: 'Edukasi', title: 'Pembelajaran Lapangan' },
  { src: '/assets/menangkap ikan.jpeg', alt: 'Siswa menangkap ikan di kolam praktikum', tag: 'Perikanan', title: 'Menangkap Ikan di Kolam' },
  { src: '/assets/outdoor_students.jpg', alt: 'Keceriaan siswa selama kegiatan luar ruang', tag: 'Kunjungan', title: 'Keceriaan Siswa', span: 'wide' },
  { src: '/assets/greenhouse_melon.jpg', alt: 'Kunjungan ke greenhouse melon Polinela', tag: 'Pertanian', title: 'Greenhouse Melon' },
  { src: '/assets/koi_fish.jpg', alt: 'Pengenalan budidaya ikan koi di Polinela', tag: 'Perikanan', title: 'Budidaya Ikan Koi' }
];

const PROGRAM_HIGHLIGHTS = [
  {
    num: '01',
    title: 'Learn by Doing',
    desc: 'Belajar melalui pengalaman langsung secara interaktif dan aplikatif.'
  },
  {
    num: '02',
    title: 'Explore',
    desc: 'Mengenal dunia lingkungan, pertanian, pangan, dan perkebunan.'
  },
  {
    num: '03',
    title: 'Fun Activity',
    desc: 'Aktivitas seru yang menyenangkan untuk menumbuhkan minat belajar peserta.'
  },
  {
    num: '04',
    title: 'Real Experience',
    desc: 'Merasakan langsung proses dari menanam, mengolah, hingga panen.'
  }
];

const Home = () => {
  const [activeTab, setActiveTab] = useState('Semua');
  const [openFaq, setOpenFaq] = useState(0);
  const [packages, setPackages] = useState([]);
  const [activities, setActivities] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState('');

  const fetchHomeData = useCallback(async () => {
    setDataLoading(true);
    setDataError('');
    try {
      const [pkgRes, actRes] = await Promise.all([
        api.get('/api/packages'),
        api.get('/api/activities')
      ]);
      const activePackages = Array.isArray(pkgRes.data)
        ? pkgRes.data.filter((p) => p.isActive !== false)
        : [];
      const activeActivities = Array.isArray(actRes.data)
        ? actRes.data.filter((a) => a.isActive !== false)
        : [];
      setPackages(activePackages);
      setActivities(activeActivities);
    } catch (err) {
      console.error('Gagal memuat data beranda:', err);
      setDataError('Gagal memuat data paket dan aktivitas dari server. Pastikan server backend aktif.');
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHomeData();
  }, [fetchHomeData]);

  const categories = ['Semua', ...new Set(activities.map((a) => a.category).filter(Boolean))];

  const filteredActivities = activeTab === 'Semua'
    ? activities
    : activities.filter((a) => a.category === activeTab);

  const minPrice = packages.length > 0
    ? Math.min(...packages.map((p) => Number(p.price) || 0))
    : null;
  const minParticipants = packages.length > 0
    ? Math.min(...packages.map((p) => Number(p.minParticipants) || 20))
    : 20;
  const visitCountSummary = packages.length > 0
    ? [...new Set(packages.map((p) => p.visitCount).filter(Boolean))].join(' / ')
    : '2';

  const packagePriceSummary = packages.length > 0
    ? packages
        .map((p) => `${p.name} ${formatRupiah(p.price)}/anak (minimal ${p.minParticipants || 20} anak, ${p.visitCount || 2} pilihan kegiatan)`)
        .join('; ')
    : 'Informasi harga paket dapat dilihat pada bagian Paket Kunjungan setelah data dimuat.';

  const activityNamesList = activities.length > 0
    ? activities.map((a) => a.name).join(', ')
    : 'Daftar aktivitas akan tampil saat terhubung ke server.';

  const faqs = [
    {
      q: 'Berapa biaya Paket Kunjungan Edukasi Polinela?',
      a:
        packages.length === 1
          ? `1 Paket Edukasi ${(Number(packages[0].price) || 35000).toLocaleString('id-ID')}/anak (Minimal ${packages[0].minParticipants || 20} anak, ${packages[0].visitCount || 2} pilihan)`
          : `Tersedia ${packages.length || 'beberapa'} pilihan paket resmi: ${packagePriceSummary}.`
    },
    {
      q: 'Berapa aktivitas yang bisa dipilih dalam 1 paket?',
      a: `Setiap paket mencakup ${visitCountSummary} pilihan kegiatan edukatif dengan minimal ${minParticipants} peserta anak per rombongan.`
    },
    {
      q: 'Aktivitas apa saja yang tersedia?',
      a: activities.length > 0
        ? `Terdapat ${activities.length} aktivitas aktif yang tersedia: ${activityNamesList}.`
        : 'Daftar aktivitas belum dapat dimuat dari server.'
    },
    {
      q: 'Bagaimana cara melakukan reservasi atau booking?',
      a: 'Reservasi dapat dilakukan langsung melalui portal website ini: daftarkan akun Anda, klik tombol Booking Sekarang, pilih jadwal serta 2 aktivitas yang diinginkan, lalu pantau status persetujuan dan pembayaran melalui halaman Dashboard.'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 overflow-x-hidden selection:bg-blue-700 selection:text-white">
      {/* SECTION 1: HERO */}
      <section id="beranda" className="relative min-h-[88vh] flex flex-col justify-center pt-28 sm:pt-32 pb-16 overflow-hidden bg-slate-950 border-b border-slate-800">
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
          {/* Satu lapisan overlay gradien fungsional agar teks hero memenuhi kontras WCAG AA */}
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/70 to-slate-950/45" />
        </div>

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-auto py-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 text-left">
              <p className="text-sm font-semibold text-slate-300 mb-3">
                Unit Pengelola Bisnis Politeknik Negeri Lampung
              </p>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.12] mb-5 text-white">
                Explore, Learn <br className="hidden sm:block" />
                <span className="text-amber-300">&amp; Grow!</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-200 mb-7 max-w-xl leading-relaxed">
                Pengalaman belajar langsung melalui aktivitas pertanian, perkebunan, pangan, dan lingkungan di Politeknik Negeri Lampung.
              </p>

              {/* Ringkasan Harga (Tipografi bersih tanpa kotak/pil dekoratif) */}
              <div className="mb-8 py-4 border-y border-white/20 max-w-lg flex flex-wrap items-center gap-x-6 gap-y-3">
                <div>
                  <span className="text-xs text-slate-300 block mb-0.5">Biaya Kunjungan</span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl sm:text-3xl font-extrabold text-amber-300">
                      {minPrice !== null
                        ? packages.length > 1
                          ? `Mulai ${formatRupiah(minPrice)}`
                          : formatRupiah(minPrice)
                        : 'Memuat...'}
                    </span>
                    <span className="text-xs font-medium text-slate-300">/ anak</span>
                  </div>
                </div>

                <div className="h-9 w-px bg-white/20 hidden sm:block" aria-hidden="true" />

                <div className="flex items-center gap-6 text-sm text-slate-200">
                  <div>
                    <span className="text-xs text-slate-300 block mb-0.5">Kegiatan</span>
                    <span className="font-bold text-white">{visitCountSummary} Pilihan</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-300 block mb-0.5">Peserta</span>
                    <span className="font-bold text-white">Min. {minParticipants} Anak</span>
                  </div>
                </div>
              </div>

              {/* Aksi Utama */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                <Link
                  to="/booking"
                  className="px-6 py-3.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl font-bold text-sm sm:text-base transition-colors inline-flex items-center justify-center gap-2"
                >
                  <span>Reservasi Kunjungan</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <a
                  href="#aktivitas"
                  className="px-6 py-3.5 bg-slate-900/80 hover:bg-slate-800 text-white border border-slate-500 rounded-xl font-bold text-sm sm:text-base transition-colors inline-flex items-center justify-center"
                >
                  Lihat Daftar Aktivitas
                </a>
              </div>
            </div>

            {/* Visual Poster Utama (Full tanpa terpotong) */}
            <div className="lg:col-span-5">
              <div className="mx-auto max-w-xs sm:max-w-sm lg:max-w-[380px] rounded-2xl overflow-hidden border border-slate-700 bg-slate-900">
                <img
                  src="/assets/poster_full.jpg"
                  alt="Poster resmi Kunjungan Edukasi Polinela"
                  width="723"
                  height="1024"
                  fetchPriority="high"
                  className="w-full h-auto block"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: TENTANG PROGRAM (Split 2 Kolom - Variasi Ritme) */}
      <section id="tentang" className="py-16 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight mb-4">
                Belajar Tidak Harus di Dalam Kelas
              </h2>
              <p className="text-slate-600 text-base leading-relaxed">
                Melalui Paket Kunjungan Edukasi Polinela, peserta diajak belajar langsung melalui berbagai aktivitas yang menyenangkan dan edukatif.
              </p>
            </div>

            <div className="lg:col-span-7 divide-y divide-slate-200 border-t border-b border-slate-200 bg-white rounded-2xl px-6">
              {PROGRAM_HIGHLIGHTS.map((item) => (
                <div key={item.num} className="py-5 flex items-start gap-4">
                  <span className="text-sm font-extrabold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg px-2.5 py-1 shrink-0">
                    {item.num}
                  </span>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-1">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: AKTIVITAS EDUKATIF */}
      <section id="aktivitas" className="py-20 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-6">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-3">
              {activities.length > 0
                ? `${activities.length} Pilihan Aktivitas Edukatif`
                : 'Pilihan Aktivitas Edukatif'}
            </h2>
            <p className="text-slate-600 text-base leading-relaxed">
              {minPrice !== null ? (
                <>
                  Paket kunjungan seharga <span className="text-blue-700 font-bold">{formatRupiah(minPrice)} / anak</span> mencakup <span className="font-bold text-slate-800">{visitCountSummary} pilihan kegiatan</span> dari daftar aktif di bawah ini.
                </>
              ) : (
                'Pilihan kegiatan praktik lapangan dan laboratorium di Politeknik Negeri Lampung.'
              )}
            </p>
          </div>

          {/* Filter Kategori (1 baris rapi di bawah judul) */}
          {!dataLoading && !dataError && activities.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap mb-8 pb-6 border-b border-slate-200">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={activeTab === cat}
                  onClick={() => setActiveTab(cat)}
                  className={`min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                    activeTab === cat
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {dataLoading ? (
            <div className="py-16 text-center text-slate-600 font-medium">
              Memuat daftar aktivitas dari server...
            </div>
          ) : dataError ? (
            <div className="max-w-lg mx-auto p-6 bg-rose-50 border border-rose-200 rounded-2xl text-center">
              <AlertCircle className="w-8 h-8 text-rose-700 mx-auto mb-2" aria-hidden="true" />
              <p className="text-sm font-semibold text-rose-900 mb-4">{dataError}</p>
              <button
                type="button"
                onClick={fetchHomeData}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-xs font-bold transition-colors"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Coba Lagi</span>
              </button>
            </div>
          ) : activities.length === 0 ? (
            <div className="max-w-lg mx-auto py-10 px-6 text-center bg-slate-50 rounded-2xl border border-slate-200">
              <p className="text-sm font-bold text-slate-800 mb-1">
                Belum ada aktivitas edukasi aktif saat ini.
              </p>
              <p className="text-xs text-slate-600 mb-4">
                Silakan muat ulang atau hubungi WhatsApp UPB Polinela (0852-6732-6913) untuk informasi jadwal terbaru.
              </p>
              <button
                type="button"
                onClick={fetchHomeData}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold transition-colors"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Muat Ulang</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredActivities.map((act, index) => {
                const num = String(index + 1).padStart(2, '0');
                const descClean = (act.description || '').trim();
                const isRedundantDesc = descClean.toLowerCase() === (act.name || '').trim().toLowerCase();
                return (
                  <div
                    key={act.id || index}
                    className="bg-slate-50 hover:bg-white p-5 rounded-2xl border border-slate-200 hover:border-blue-400 transition-colors flex items-start gap-4"
                  >
                    <span className="text-xs font-extrabold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg px-2.5 py-1 shrink-0 mt-0.5">
                      {num}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-bold text-slate-900 leading-snug mb-1">
                        {act.name}
                      </h3>
                      <p className="text-xs font-semibold text-emerald-700 mb-1.5">
                        {act.category || 'Edukasi'}
                      </p>
                      {descClean && !isRedundantDesc && (
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {descClean}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 5: GALERI DOKUMENTASI (Layout Editorial Asimetris) */}
      <section id="galeri" className="py-24 bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-3">
              Dokumentasi Kunjungan Edukasi
            </h2>
            <p className="text-slate-600 text-base">
              Foto asli kegiatan belajar siswa di kebun, kolam, dan laboratorium Politeknik Negeri Lampung.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 lg:auto-rows-[220px] gap-4">
            {GALLERY_PHOTOS.map((photo, idx) => {
              const isFeatured = photo.span === 'featured';
              const isWide = photo.span === 'wide';
              const spanClass = isFeatured
                ? 'sm:col-span-2 lg:col-span-2 lg:row-span-2 h-64 sm:h-80 lg:h-full'
                : isWide
                ? 'sm:col-span-2 lg:col-span-2 h-56 sm:h-64 lg:h-full'
                : 'h-56 lg:h-full';

              return (
                <figure
                  key={idx}
                  className={`relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 ${spanClass}`}
                >
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    width={isFeatured || isWide ? 720 : 360}
                    height={isFeatured ? 456 : 220}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                  <figcaption className="absolute bottom-3.5 left-4 right-4 text-white">
                    <span className="text-xs font-semibold text-slate-200 block mb-0.5">
                      {photo.tag}
                    </span>
                    <p className={`${isFeatured ? 'text-lg' : 'text-sm'} font-bold leading-snug`}>
                      {photo.title}
                    </p>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 6: PAKET & HARGA */}
      <section id="harga" className="py-24 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-3">
              Pilihan Paket &amp; Biaya Kunjungan
            </h2>
            <p className="text-slate-600 text-base">
              Tarif resmi Unit Pengelola Bisnis Politeknik Negeri Lampung per peserta anak.
            </p>
          </div>

          {dataLoading ? (
            <div className="py-12 text-center text-slate-600 font-medium">
              Memuat informasi paket dari server...
            </div>
          ) : dataError ? (
            <div className="max-w-lg mx-auto p-6 bg-rose-50 border border-rose-200 rounded-2xl text-center">
              <AlertCircle className="w-8 h-8 text-rose-700 mx-auto mb-2" aria-hidden="true" />
              <p className="text-sm font-semibold text-rose-900 mb-4">{dataError}</p>
              <button
                type="button"
                onClick={fetchHomeData}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-xs font-bold transition-colors"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Coba Lagi</span>
              </button>
            </div>
          ) : packages.length === 0 ? (
            <div className="max-w-lg mx-auto py-10 px-6 text-center bg-slate-50 rounded-2xl border border-slate-200">
              <p className="text-sm font-bold text-slate-800 mb-1">
                Belum ada paket kunjungan aktif saat ini.
              </p>
              <p className="text-xs text-slate-600 mb-4">
                Hubungi WhatsApp UPB Polinela (0852-6732-6913) untuk informasi paket terbaru atau muat ulang halaman.
              </p>
              <button
                type="button"
                onClick={fetchHomeData}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold transition-colors"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Muat Ulang</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap justify-center items-stretch gap-6">
              {packages.map((pkg, idx) => {
                const facilitiesList = pkg.facilities
                  ? pkg.facilities.split(',').map((f) => f.trim()).filter(Boolean)
                  : [];
                const cardWidthClass =
                  packages.length === 1
                    ? 'w-full max-w-xl'
                    : 'w-full md:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)] max-w-md';
                return (
                  <article
                    key={pkg.id || idx}
                    className={`${cardWidthClass} bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 hover:border-blue-400 transition-colors flex flex-col justify-between`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-2.5">
                        <span className="text-xs font-bold text-blue-700 truncate">
                          {pkg.category || 'Paket Edukasi Polinela'}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold shrink-0">
                          {pkg.visitCount || 2} Kegiatan
                        </span>
                      </div>

                      <h3 className="text-xl font-extrabold text-slate-900 mb-4 leading-snug">
                        {pkg.name}
                      </h3>

                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 mb-4 flex items-center justify-between gap-3">
                        <div className="flex items-baseline gap-1">
                          <span className="text-2xl sm:text-3xl font-extrabold text-blue-700">
                            {formatRupiah(pkg.price)}
                          </span>
                          <span className="text-xs font-semibold text-slate-600">/ anak</span>
                        </div>
                        <div className="flex items-center gap-1 text-xs font-semibold text-slate-700 shrink-0">
                          <Users className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                          <span>Min. {pkg.minParticipants || 20}</span>
                        </div>
                      </div>

                      {pkg.shortDescription && (
                        <p className="text-sm text-slate-600 mb-4 leading-relaxed line-clamp-2">
                          {pkg.shortDescription}
                        </p>
                      )}

                      <ul className="space-y-2 mb-6 pt-3 border-t border-slate-100">
                        <li className="flex items-start gap-2 text-xs sm:text-sm text-slate-700">
                          <Clock className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>Durasi: {pkg.duration || '180 Menit'}</span>
                        </li>
                        <li className="flex items-start gap-2 text-xs sm:text-sm text-slate-700">
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>Memilih tepat {pkg.visitCount || 2} dari {activities.length || 13} aktivitas aktif</span>
                        </li>
                        {facilitiesList.slice(0, 4).map((fac, fIdx) => (
                          <li key={fIdx} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700">
                            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                            <span>{fac}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Link
                      to="/booking"
                      className="w-full block text-center py-3 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-sm transition-colors"
                    >
                      Pilih {pkg.name}
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 7: FAQ (Split 2 Kolom) */}
      <section id="faq" className="py-16 bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-4">
              <h2 className="text-3xl font-extrabold text-slate-900 mb-3">
                Pertanyaan yang Sering Diajukan
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-6">
                Informasi seputar biaya, jumlah peserta, pilihan kegiatan, dan cara reservasi kunjungan sekolah.
              </p>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5 text-sm text-slate-700">
                <div className="flex items-center gap-2.5 font-semibold text-slate-900">
                  <PhoneCall className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                  <span>WhatsApp UPB: 0852-6732-6913</span>
                </div>
                <div className="flex items-start gap-2.5 text-xs text-slate-600">
                  <MapPin className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Jl. Soekarno Hatta No. 10, Rajabasa Raya, Bandar Lampung</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-3">
              {faqs.map((faq, i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={openFaq === i}
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="w-full p-5 text-left font-bold text-slate-900 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                  >
                    <span className="text-sm sm:text-base">{faq.q}</span>
                    <ChevronDown
                      aria-hidden="true"
                      className={`w-5 h-5 text-blue-700 shrink-0 transition-transform duration-200 ${openFaq === i ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {openFaq === i && (
                    <div className="px-5 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="py-10 bg-slate-900 text-slate-300 border-t border-slate-800 text-xs sm:text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-7 border-b border-slate-800">
            <div>
              <p className="font-extrabold text-white text-base mb-1">Paket Kunjungan Edukasi Polinela</p>
              <p className="text-slate-300">Unit Pengelola Bisnis Badan Layanan Umum • Politeknik Negeri Lampung</p>
              <p className="text-slate-400 text-xs mt-1">
                Jl. Soekarno Hatta No. 10, Rajabasa Raya, Bandar Lampung 35141
              </p>
            </div>

            <nav aria-label="Navigasi footer" className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <a href="#beranda" className="hover:text-white transition-colors whitespace-nowrap">Beranda</a>
              <a href="#tentang" className="hover:text-white transition-colors whitespace-nowrap">Tentang</a>
              <a href="#aktivitas" className="hover:text-white transition-colors whitespace-nowrap">Aktivitas</a>
              <a href="#galeri" className="hover:text-white transition-colors whitespace-nowrap">Galeri</a>
              <a href="#harga" className="hover:text-white transition-colors whitespace-nowrap">Harga</a>
              <a href="#faq" className="hover:text-white transition-colors whitespace-nowrap">FAQ</a>
              <a
                href="https://blu.polinela.ac.id/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs sm:text-sm transition-colors whitespace-nowrap"
              >
                <span>Tentang BLU Polinela</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            </nav>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-400">
            <p>© {new Date().getFullYear()} Unit Pengelola Bisnis Polinela. Hak cipta dilindungi.</p>
            <p>Politeknik Negeri Lampung</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
