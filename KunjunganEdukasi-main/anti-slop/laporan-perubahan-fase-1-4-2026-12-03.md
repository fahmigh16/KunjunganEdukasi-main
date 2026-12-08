# Laporan Sebelum & Sesudah Perubahan (Fase 1 - Fase 4)

- **Proyek:** Sistem Reservasi Kunjungan Edukasi Polinela (`KunjunganEdukasi-main`)
- **Tanggal Laporan:** 3 Desember 2026
- **Referensi Audit:** `anti-slop/audit-001-2026-12-02.md`
- **Cakupan:** Semua perbaikan yang sudah dieksekusi pada **Fase 1, Fase 2, Fase 3, dan Fase 4** (sebelum masuk ke Fase 5: Poles Visual & Verifikasi Browser).

---

## Ringkasan Metrik Sebelum vs Sesudah

| Indikator | Sebelum Perubahan | Sesudah Perubahan (Fase 1 - 4) |
|---|---|---|
| Cara menjalankan dev | Harus 2 terminal terpisah (`dev:backend` & `dev:frontend`), tidak ada script `dev` di root | Cukup 1 perintah `npm run dev` di `KunjunganEdukasi-main` |
| File `node_modules` / `dist` / `database.sqlite` di Git | **7.581 file** ikut ter-track di Git (clone lambat) | **0 file** ter-track (dikeluarkan via `git rm --cached` + `.gitignore`) |
| Password & quick login di bundle JS frontend | `admin123`, `keuangan123`, `user123` tertanam di kode frontend; 1 klik login Admin/Keuangan | **0** password hardcode; tombol quick login & `switchAccount` dihapus |
| Dokumen skripsi `bab4.html` di folder publik | Terbuka publik di `/bab4.html` (`frontend/public/`) | Dipindahkan ke `docs/bab4.html` (tidak disajikan publik) |
| URL `http://localhost:5000` hardcode di frontend | **40 kali** tersebar di 8 file | **1 tempat** terpusat di `src/services/api.js` (`VITE_API_URL`) |
| Akurasi data paket & aktivitas di Beranda | Hardcode & bertentangan ("Rp35.000", "14 aktivitas" vs "13 pilihan") | Dinamis langsung dari `/api/packages` & `/api/activities` (loading, error, empty state) |
| Ukuran bundle JS utama (`vite build`) | **711,71 KB** (1 chunk besar, peringatan Vite >500 KB) | **395,11 KB** (gzip 120,40 KB), 0 peringatan, halaman dashboard dipecah `React.lazy` |
| Ukuran logo di Navbar | `logo-upb.png` (**1.201 KB**) + `logo-blu-speed.png` (**118 KB**) = 1.319 KB | `logo-upb-sm.png` (**24 KB**) + `logo-blu-speed.webp` (**4 KB**) = **28 KB** (-98%) |
| `focus:outline-none` tanpa pengganti (halaman aktif) | **45+ tempat** (pengguna keyboard kehilangan indikator fokus) | **0** (diganti `focus-visible:ring-2` + `:focus-visible` global) |
| `alert()` / `window.confirm()` bawaan browser (aktif) | **16 pemanggilan** memblokir halaman | **0** (diganti Toast non-blocking & Modal Konfirmasi dengan `Escape`) |
| Em dash (`—`) di teks UI | 1 ditemukan (`UserDashboard.jsx`) | **0** |
| CSS override `!important` untuk BookingWizard | **60+ baris** override paksa di `index.css` + skrip `patch.cjs` | **0** (`patch.cjs` dihapus, gaya ditulis langsung di JSX `BookingWizard.jsx`) |
| Kelas animasi mati (`animate-in`) tanpa plugin | 5 tempat (`Navbar.jsx`, `KeuanganDashboard.jsx`) | **0** |

---

## Detail Perubahan per Fase

### Fase 1: Keamanan & Kebersihan Repo (`#11, T1, T3, T4, T5, T6, T7`)

| ID | Area | Sebelum | Sesudah | File Terkait |
|---|---|---|---|---|
| **#11** | Autentikasi & kredensial frontend | Halaman Login & StaffLogin memiliki tombol "Akses Cepat" yang otomatis login dengan `admin123`, `keuangan123`, dan `user123`. `AuthContext.jsx` menyimpan fungsi `switchAccount` berisi password mentah. | Tombol quick login dan `performQuickLogin` dihapus dari `StaffLogin.jsx` & `Login.jsx`. Fungsi `switchAccount` dihapus dari `AuthContext.jsx` dan referensinya dibersihkan di `Navbar.jsx` & `UserDashboard.jsx`. | `frontend/src/pages/StaffLogin.jsx`, `Login.jsx`, `UserDashboard.jsx`, `frontend/src/context/AuthContext.jsx`, `frontend/src/components/Navbar.jsx` |
| **T1** | Konsistensi `JWT_SECRET` | `authController.js` memakai fallback `'secret_key'`, sedangkan `verifyToken.js` langsung membaca `process.env.JWT_SECRET` tanpa fallback (rawan error 401 massal). | `backend/app.js` memeriksa `JWT_SECRET` saat startup (berhenti otomatis jika kosong). Fallback `'secret_key'` dihapus dari 3 tempat di `authController.js`. | `backend/app.js`, `backend/controllers/authController.js` |
| **T4** | Eksposur dokumen skripsi | `frontend/public/bab4.html` dapat diakses publik lewat URL `/bab4.html`. | Dipindahkan keluar dari `public/` ke `KunjunganEdukasi-main/docs/bab4.html`. | `docs/bab4.html` |
| **T3** | Kebersihan Git & `.gitignore` | `frontend` tidak memiliki `.gitignore`; 7.553 file `node_modules`, folder `dist/`, dan `database.sqlite` ikut masuk Git. | Membuat `frontend/.gitignore`, menambahkan `database.sqlite` ke `backend/.gitignore`, dan melepas semuanya dari tracking Git via `git rm -r --cached`. | `frontend/.gitignore`, `backend/.gitignore` |
| **T5** | Keamanan query SQL migrasi | `migrate_payment_v2.js` menyusun query `UPDATE Bookings` dengan interpolasi string langsung (`${regInv}`, `${b.id}`). | Query diubah memakai parameter `replacements` resmi Sequelize. | `backend/migrate_payment_v2.js` |
| **T6** | Konfigurasi CORS | `cors({ origin: true, credentials: true })` mengizinkan semua domain mengakses API beserta kredensial. | Dibatasi berdasarkan daftar origin dari `FRONTEND_URL` di `.env` (default `http://localhost:5173`). | `backend/app.js`, `backend/.env.example`, `backend/.env` |
| **T7** | Konsistensi variabel DB production | `config.js` membaca `DB_PASSWORD`, sedangkan `.env.example` memakai `DB_PASS`. Default dialect production tetap `sqlite`. | Menyelaraskan `process.env.DB_PASS || process.env.DB_PASSWORD` dan mengubah default dialect production menjadi `mysql`. | `backend/config/config.js` |

---

### Fase 2: Kebenaran Data & Alur API (`T2, #1, #2, #3`)

| ID | Area | Sebelum | Sesudah | File Terkait |
|---|---|---|---|---|
| **T2** | Base URL API frontend | `http://localhost:5000` ditulis langsung di 40 tempat pada 8 file berbeda. | Dibuat instance terpusat `frontend/src/services/api.js` (membaca `VITE_API_URL` + interceptor token otomatis) beserta `frontend/.env.example`. Seluruh 40 pemanggilan dialihkan ke `api` / `API_BASE_URL`. | `frontend/src/services/api.js`, `frontend/.env.example`, `AuthContext.jsx`, `BookingWizard.jsx`, `PaymentPage.jsx`, `UserDashboard.jsx`, `AdminDashboard.jsx`, `KeuanganDashboard.jsx`, `PimpinanDashboard.jsx` |
| **#1** | Data Beranda vs Database | `Home.jsx` menampilkan daftar 13 aktivitas hardcode namun berlabel "14 AKTIVITAS EDUKATIF", serta hanya menampilkan 1 paket Rp35.000 "Bebas Pilih Aktivitas" (bertentangan dengan 2 paket resmi & aturan tepat 2 kegiatan di DB). | `Home.jsx` mengambil paket (`/api/packages`) dan aktivitas (`/api/activities`) langsung dari backend, lengkap dengan loading, error (tombol Coba Lagi), dan empty state. Harga Hero, kartu paket, ikon aktivitas (`iconName`), jumlah aktivitas, dan FAQ semuanya sinkron dengan database. | `frontend/src/pages/Home.jsx` |
| **#2** | Data fallback palsu di Katalog | `Catalog.jsx` menampilkan `FALLBACK_PACKAGES` fiktif (termasuk paket Rp50.000 yang tidak ada di DB) saat API gagal. | Fallback fiktif dihapus dan diganti error/empty state jujur (kemudian pada Fase 3 halaman `/katalog` dihapus sesuai keputusan pemilik proyek). | `frontend/src/pages/Catalog.jsx` |
| **#3** | Verifikasi 3 foto galeri | Ukuran 3 foto (`outdoor_students.jpg`, `greenhouse_melon.jpg`, `koi_fish.jpg`) kecil (10-13 KB) sehingga perlu konfirmasi keasliannya. | Dikonfirmasi langsung oleh pemilik proyek sebagai dokumentasi asli kegiatan Polinela sehingga tetap dipertahankan. | `frontend/src/pages/Home.jsx` |

---

### Fase 3: Kebersihan Kode & Arsitektur (`#10, #12, T9, T10, T11, T12`)

| ID | Area | Sebelum | Sesudah | File Terkait |
|---|---|---|---|---|
| **#10** | Patch skrip & CSS `!important` | Terdapat `frontend/patch.cjs` (skrip `str.replace` untuk `AdminDashboard.jsx`) dan 60+ baris CSS override `!important` untuk `.booking-wizard-page` di `index.css`. | `patch.cjs` dihapus (perubahannya sudah ada di sumber). Blok override `!important` di `index.css` dihapus dan gaya gelap/kaca ditulis langsung di kelas JSX `BookingWizard.jsx`. | `frontend/patch.cjs` (dihapus), `frontend/src/index.css`, `frontend/src/pages/BookingWizard.jsx` |
| **#12** | Kode mati & penyesuaian route | Route `/katalog` tidak terhubung ke menu mana pun. Kelas `animate-in` dipakai 5 kali tanpa plugin `tailwindcss-animate`. Route `/keuangan/*` hanya menerima role `keuangan` & `admin`. | File `Catalog.jsx` & route `/katalog` dihapus. Kelas `animate-in` dihapus dari `Navbar.jsx` & `KeuanganDashboard.jsx`. Role `pimpinan` & `keuangan` tetap dipertahankan dan disatukan pada akses `/keuangan/*` (`['keuangan', 'pimpinan', 'admin']`). | `frontend/src/pages/Catalog.jsx` (dihapus), `App.jsx`, `Navbar.jsx`, `KeuanganDashboard.jsx` |
| **T11** | Skrip sekali pakai tercecer | 6 skrip sekali pakai di `backend/` (`delete_padi.js`, `delete_padi2.js`, `migrate.js`, `migrate2.js`, `reset_db.js`, `setup_associations.js`) dan `crop_poster.ps1` di `frontend/`. | Seluruh 7 skrip diarsipkan rapi ke `KunjunganEdukasi-main/scripts/archive/` (tetap aman jika sewaktu-waktu dibutuhkan). | `scripts/archive/` |
| **T9** | Script `npm run dev` | Root `KunjunganEdukasi-main/package.json` tidak memiliki script `dev`. | Ditambahkan `scripts/dev.js` (tanpa dependensi tambahan) dan `"dev": "node scripts/dev.js"` di `package.json` untuk menyalakan backend + frontend bersamaan. | `KunjunganEdukasi-main/package.json`, `KunjunganEdukasi-main/scripts/dev.js` |
| **T10** | Code splitting bundle JS | Semua halaman di-import statis di `App.jsx` (bundle utama 711 KB, muncul peringatan Vite >500 KB). | Halaman sekunder & dashboard dimuat dengan `React.lazy` + `<Suspense>` (bundle utama turun ke 395 KB, 0 peringatan). | `frontend/src/App.jsx` |
| **T12** | Navigasi SPA tombol Booking | Tombol Booking di `Home.jsx` memakai `<a href="/booking">` yang me-reload seluruh browser. | Diganti menjadi `<Link to="/booking">` dari `react-router-dom`. | `frontend/src/pages/Home.jsx` |

---

### Fase 4: Aksesibilitas, UX & Performa (`#4, #5, #6, #7, #8, #9, #13`)

| ID | Area | Sebelum | Sesudah | File Terkait |
|---|---|---|---|---|
| **#4** | Em dash di teks UI | Teks status `Booking Disetujui — Bayar Registrasi` memakai em dash. | Diubah menjadi `Booking Disetujui: Bayar Registrasi`. | `frontend/src/pages/UserDashboard.jsx` |
| **#5** | Indikator fokus keyboard | 45+ elemen memakai `focus:outline-none` tanpa indikator pengganti. | Ditambahkan `:focus-visible` global (outline biru 2px) di `index.css` dan seluruh `focus:outline-none` di halaman aktif diganti `focus-visible:ring-2`. | `frontend/src/index.css`, `Login.jsx`, `Register.jsx`, `StaffLogin.jsx`, `BookingWizard.jsx`, `PaymentPage.jsx`, `AdminDashboard.jsx`, `KeuanganDashboard.jsx` |
| **#6** | Kontras & teks mikro | Placeholder `placeholder-white/40`, ikon `text-white/50`, placeholder form booking `0.48`, dan teks mikro `text-[10px]` di banyak tempat. | Opasitas dinaikkan (`placeholder-white/70`, `text-white/75`, placeholder booking `0.72`, overlay video Hero diperkuat) dan teks mikro `text-[10px]` dinaikkan ke `text-xs` (12px). | `index.css`, `Home.jsx`, `Login.jsx`, `Register.jsx`, `StaffLogin.jsx`, `BookingWizard.jsx`, `UserDashboard.jsx`, `AdminDashboard.jsx`, `KeuanganDashboard.jsx` |
| **#7** | Semantik HTML, ARIA & Cursor | `<html lang="en">`, tombol Logout tanpa `aria-label`, tombol menu & FAQ tanpa `aria-expanded`, tab kategori tanpa `aria-pressed`, cursor tombol tidak diset di base layer Tailwind v4. | Diubah ke `<html lang="id">`, ditambah `aria-label`, `aria-expanded`, `aria-pressed`, `aria-hidden="true"`, serta aturan base `cursor: pointer` / `cursor: not-allowed` di `index.css`. | `frontend/index.html`, `frontend/src/index.css`, `Navbar.jsx`, `Home.jsx` |
| **#8** | `prefers-reduced-motion` & kontrol video | Badge harga melayang terus (`repeat: Infinity`) dan video Hero autoplay tanpa tombol jeda. | Ditambahkan media query `prefers-reduced-motion: reduce` di `index.css`, `useReducedMotion()` di `Home.jsx`, serta tombol **Jeda / Putar Video** pada Hero. | `frontend/src/index.css`, `frontend/src/pages/Home.jsx` |
| **#9** | Performa font & media | Font dimuat lewat `@import` (render-blocking), logo Navbar 1,3 MB, gambar tanpa dimensi/`loading="lazy"`, hero tanpa `fetchPriority`. | Font dipindah ke `<link rel="preconnect">` + `<link>` di `index.html`; dibuat `logo-upb-sm.png` (24 KB) & dipakai `logo-blu-speed.webp` (4 KB); ditambah `width`/`height`, `fetchPriority="high"` di Hero, dan `loading="lazy" decoding="async"` di 12 foto galeri. | `frontend/index.html`, `frontend/public/logo-upb-sm.png`, `Navbar.jsx`, `Home.jsx` |
| **#13** | Notifikasi & dialog konfirmasi | 16 pemanggilan `alert()` dan `window.confirm()` bawaan browser. | Dibuat `FeedbackContext.jsx` (Toast non-blocking + Modal Konfirmasi dengan dukungan tombol `Escape`), dipasang di `App.jsx`, dan menggantikan seluruh 16 `alert()`/`confirm()`. | `frontend/src/context/FeedbackContext.jsx`, `App.jsx`, `AdminDashboard.jsx`, `KeuanganDashboard.jsx`, `PaymentPage.jsx`, `UserDashboard.jsx` |

---

## Ringkasan Daftar File yang Berubah

### File Baru Dibuat
- `KunjunganEdukasi-main/anti-slop/audit-001-2026-12-02.md`
- `KunjunganEdukasi-main/anti-slop/laporan-perubahan-fase-1-4-2026-12-03.md`
- `KunjunganEdukasi-main/scripts/dev.js`
- `KunjunganEdukasi-main/frontend/.env.example`
- `KunjunganEdukasi-main/frontend/.gitignore`
- `KunjunganEdukasi-main/frontend/public/logo-upb-sm.png`
- `KunjunganEdukasi-main/frontend/src/services/api.js`
- `KunjunganEdukasi-main/frontend/src/context/FeedbackContext.jsx`

### File Dipindahkan / Diarsipkan
- `frontend/public/bab4.html` -> `docs/bab4.html`
- `backend/delete_padi.js`, `delete_padi2.js`, `migrate.js`, `migrate2.js`, `reset_db.js`, `setup_associations.js`, `frontend/crop_poster.ps1` -> `scripts/archive/`

### File Dihapus
- `frontend/patch.cjs`
- `frontend/src/pages/Catalog.jsx`
- *(Serta `frontend/node_modules`, `frontend/dist`, dan `backend/database.sqlite` dilepas dari tracking Git saja, file lokal tetap ada).*

### File Dimodifikasi
- **Root:** `KunjunganEdukasi-main/package.json`
- **Backend:** `app.js`, `config/config.js`, `controllers/authController.js`, `migrate_payment_v2.js`, `.env.example`, `.gitignore`
- **Frontend:** `index.html`, `src/index.css`, `src/App.jsx`, `src/components/Navbar.jsx`, `src/context/AuthContext.jsx`, `src/pages/Home.jsx`, `src/pages/Login.jsx`, `src/pages/Register.jsx`, `src/pages/StaffLogin.jsx`, `src/pages/BookingWizard.jsx`, `src/pages/PaymentPage.jsx`, `src/pages/UserDashboard.jsx`, `src/pages/admin/AdminDashboard.jsx`, `src/pages/keuangan/KeuanganDashboard.jsx`, `src/pages/pimpinan/PimpinanDashboard.jsx`

---

## Status Tersisa (Belum Dieksekusi)

- **Fase 5 (`#14, #15, #16 - #29`):** Pembuatan `DESIGN.md`, penyelarasan palet & copywriting Bahasa Indonesia penuh, pengurangan gradien/glassmorphism/shadow/eyebrow badge berlebihan, variasi ritme section & galeri, serta verifikasi *click-through* langsung di browser (desktop & mobile 375px).
- **T8 (Opsional lanjutan):** Pemendekan masa berlaku token JWT (saat ini 7 hari di `localStorage`) atau migrasi ke cookie `httpOnly`.
