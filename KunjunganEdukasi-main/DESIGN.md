# DESIGN.md: Kunjungan Edukasi Polinela

## Design Read
Membaca produk ini sebagai: **portal informasi dan reservasi kunjungan edukasi lapangan untuk guru dan sekolah (TK-SMA)**, dengan bahasa visual **institusi pendidikan vokasi yang hangat, terpercaya, dan dekat dengan alam**, dial **ENERGY 2 / RHYTHM 2 / MOTION 1**.

## Dial Liveliness
- **ENERGY 2 (Seimbang):** Terbuka dan ramah untuk pendidik/siswa, namun tetap formal sebagai layanan resmi Unit Pengelola Bisnis (UPB) Politeknik Negeri Lampung.
- **RHYTHM 2 (Bervariasi Terukur):** Komposisi antar-section berubah mengikuti jenis konten (Hero 2 kolom, Bar Institusi ringkas, Tentang Program split 2 kolom, Aktivitas bertab, Galeri editorial asimetris, Paket 2 kolom, FAQ akordion).
- **MOTION 1 (Tenang/Fungsional):** Hanya transisi hover/state halus dan perpindahan tab; tidak ada animasi melayang terus-menerus atau efek scale berlebihan.

## Palet Warna (2 Inti + 1 Aksen + Netral)
- **Inti 1 - Biru Polinela (`#1d4ed8` / `#1e3a8a`):** Warna identitas resmi institusi dan tombol aksi utama.
- **Inti 2 - Hijau Kebun (`#15803d` / `#ecfdf5`):** Mewakili karakter pertanian, perkebunan, dan kegiatan luar ruang kampus.
- **Aksen - Amber Hangat (`#d97706` / `#fef3c7`):** Dipakai hemat hanya untuk penanda harga awal atau sorotan penting.
- **Netral:** Slate gelap (`#0f172a`, `#334155`, `#64748b`) untuk tipografi dan permukaan terang (`#ffffff`, `#f8fafc`, `#e2e8f0`).

## Tipografi
- **Font:** `Outfit` (sans-serif geometris).
- **Alasan:** Geometris yang ramah dan mudah dipindai oleh guru maupun orang tua, memiliki ketebalan lengkap (400-800) untuk membedakan judul, angka harga, dan isi paragraf tanpa perlu font kedua.

## Skala Sudut (Border Radius)
- **Tombol & Input:** `rounded-xl` (12px) untuk kesan tegas dan rapi.
- **Kartu & Panel:** `rounded-2xl` (16px) untuk memisahkan wadah konten.
- **Pil (`rounded-full`):** Khusus untuk tab filter kategori dan badge status fungsional.

## Aturan Teknik Visual (Alasan Tertulis / R-31)
- **Glassmorphism (maks. 2 elemen):** Hanya pada bar navigasi atas (`Navbar`) agar transisi di atas video Hero tetap mulus, serta tombol kontrol jeda video. Semua kartu dan panel konten memakai latar solid agar kontras terjamin.
- **Gradien:** Hanya pada overlay gelap di atas video Hero dan bagian bawah foto galeri agar teks putih tetap memenuhi kontras WCAG AA. Tidak ada teks gradien atau tombol gradien.
- **Shadow:** Hanya border tipis (`border-slate-200`) untuk kartu statis; shadow hanya dipakai pada elemen melayang sungguhan (navbar saat scroll, dropdown mobile, modal).
- **Ikon:** Menggunakan ikon dari `iconName` database yang relevan dengan tiap aktivitas (`Sprout`, `Fish`, `ChefHat`, `Coffee`, `Egg`, `Trees`, dll). Tidak ada ikon generik (`Rocket`, `Sparkles`).
- **Motif Identitas:** Foto dokumentasi asli siswa di kebun & laboratorium Polinela menjadi fokus utama, dipadukan dengan garis aksen Biru Polinela + Hijau Kebun.
