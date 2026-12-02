const fs = require('fs');
const PDFDocument = require('pdfkit');

const output = 'D:\\SEMPROOO\\KunjunganEdukasi-main\\BAB_IV_HASIL_DAN_PEMBAHASAN_FINAL.pdf';
const doc = new PDFDocument({ margin: 50, size: 'A4' });
const stream = fs.createWriteStream(output);
doc.pipe(stream);

function addHeading(text, level = 1) {
  const size = level === 1 ? 18 : level === 2 ? 14 : 12;
  doc.fontSize(size).font('Helvetica-Bold').text(text, { align: 'left', indent: 0 });
  doc.moveDown(0.5);
}

function addParagraph(text) {
  doc.font('Helvetica').fontSize(11).text(text, { align: 'justify', lineGap: 2 });
  doc.moveDown(0.4);
}

function addBullet(text) {
  doc.font('Helvetica').fontSize(11).text('• ' + text, { indent: 18, bullet: false });
  doc.moveDown(0.2);
}

function addTable(headers, rows) {
  const colWidths = [150, 320];
  const startX = 50;
  let y = doc.y;

  doc.font('Helvetica-Bold').fontSize(10);
  headers.forEach((header, index) => {
    doc.rect(startX + (index === 0 ? 0 : colWidths[0]), y, colWidths[index], 22).fillAndStroke('#D9EAF7', '#BFBFBF');
    doc.fillColor('#000000').text(header, startX + (index === 0 ? 8 : colWidths[0] + 8), y + 5, { width: colWidths[index] - 10, align: 'left' });
  });

  y += 22;
  doc.font('Helvetica').fontSize(9);
  rows.forEach((row) => {
    const rowY = y;
    doc.rect(startX, rowY, colWidths[0], 26).fillAndStroke('#FFFFFF', '#BFBFBF');
    doc.rect(startX + colWidths[0], rowY, colWidths[1], 26).fillAndStroke('#FFFFFF', '#BFBFBF');
    doc.fillColor('#000000').text(row[0], startX + 8, rowY + 6, { width: colWidths[0] - 10, align: 'left' });
    doc.text(row[1], startX + colWidths[0] + 8, rowY + 6, { width: colWidths[1] - 18, align: 'left' });
    y += 26;
  });
  doc.moveDown(1.2);
}

doc.font('Helvetica-Bold').fontSize(20).text('BAB IV', { align: 'center' });
doc.moveDown(0.3);
doc.font('Helvetica-Bold').fontSize(16).text('HASIL DAN PEMBAHASAN', { align: 'center' });
doc.addPage();

addHeading('4.1. Gambaran Umum Hasil Pengembangan Sistem', 1);
addParagraph('Sistem Informasi Kunjungan Edukasi berbasis web yang dikembangkan pada Unit Pengelola Bisnis Politeknik Negeri Lampung (POLINELA) merupakan solusi digital untuk mempermudah penyampaian informasi layanan kunjungan edukasi, pengelolaan reservasi, serta pemantauan data operasional. Berdasarkan hasil pemeriksaan terhadap proyek, sistem dirancang dengan pendekatan client-server yang terpisah antara frontend dan backend. Frontend dikembangkan dengan React dan Vite, sedangkan backend dibangun dengan Node.js dan Express. Data disimpan dalam SQLite pada lingkungan pengembangan, dengan Sequelize sebagai ORM.');
addParagraph('Tujuan utama pengembangan sistem ini adalah untuk mempermudah pengunjung memperoleh informasi mengenai paket edukasi, memilih kegiatan, melakukan reservasi, serta mengikuti proses pembayaran dan status pemesanan. Di sisi lain, sistem juga bertujuan membantu pengelola atau Admin dalam mengelola data booking, paket, kegiatan, serta memverifikasi pembayaran. Perkembangan lebih lanjut dari kebutuhan awal proposal adalah penambahan role Pimpinan yang memiliki akses khusus untuk melihat rekapitulasi dan statistik seluruh aktivitas kunjungan.');
addParagraph('Secara umum, website yang dibangun memiliki beberapa fungsi utama yaitu penyediaan informasi layanan kunjungan edukasi, katalog paket, registrasi dan login, proses pemesanan melalui booking wizard, pembayaran, dashboard Admin, dan dashboard Pimpinan. Sistem ini juga menerapkan role-based access control untuk membedakan hak akses setiap pengguna.');

addTable(['Peran', 'Tanggung Jawab Utama'], [
  ['Pengunjung', 'Melihat informasi layanan, memilih paket, mengajukan reservasi, mengunggah bukti pembayaran, serta melihat status pemesanan.'],
  ['Admin', 'Mengelola paket, kegiatan, booking, verifikasi pembayaran, dan data operasional.'],
  ['Pimpinan', 'Melihat ringkasan statistik, grafik, rekapitulasi, dan laporan analitik dari seluruh kunjungan.']
]);

addHeading('4.2. Hasil Perancangan Sistem', 1);
addHeading('4.2.1. Hasil Perancangan UML', 2);
addHeading('a. Use Case Diagram', 3);
addParagraph('Use case diagram menggambarkan interaksi aktor dengan sistem secara umum. Terdapat tiga aktor utama, yaitu Pengunjung, Admin, dan Pimpinan. Pengunjung memiliki akses untuk melihat katalog paket dan kegiatan, melakukan registrasi dan login, mengajukan reservasi, mengunggah bukti pembayaran, serta meninjau riwayat pemesanan. Admin memiliki akses untuk mengelola data paket, kegiatan, meninjau reservasi, memverifikasi pembayaran, serta mengatur operasional layanan. Pimpinan memiliki akses khusus untuk melihat dashboard analitik, rekapitulasi, dan data statistik seluruh kunjungan.');
addParagraph('Representasi UML singkat:');
addParagraph('Pengunjung --> [Registrasi dan Login]');
addParagraph('Pengunjung --> [Lihat Paket & Kegiatan]');
addParagraph('Pengunjung --> [Buat Reservasi]');
addParagraph('Admin --> [Review Booking]');
addParagraph('Admin --> [Verifikasi Pembayaran]');
addParagraph('Pimpinan --> [Dashboard Statistik dan Laporan]');
addParagraph('Sistem --> [Database Booking, Payment, Paket, Kegiatan]');

addHeading('b. Activity Diagram', 3);
addParagraph('Proses utama dalam sistem dimulai dari login pengguna, lalu dilanjutkan ke pembuatan booking. Setelah data booking diajukan, Admin melakukan review. Apabila booking disetujui, pengguna melanjutkan ke proses pembayaran. Setelah itu, Admin memeriksa bukti transfer dan menentukan status final. Pada sisi Pimpinan, data dari database dikumpulkan untuk menghasilkan dashboard dan rekapitulasi.');
addParagraph('[Mulai] -> Login / Registrasi -> Isi Form Booking -> Admin Review -> {Disetujui / Revisi / Tolak} -> Upload Bukti Pembayaran -> Verifikasi Pembayaran -> [Selesai]');

addHeading('c. Class Diagram', 3);
addParagraph('Struktur model pada backend menunjukkan entitas utama seperti User, Booking, Payment, EducationalPackage, Activity, Notification, BookingStatusHistory, AvailabilitySlot, dan PaymentSetting. Relasi antar entitas ini dibangun melalui asosiasi Sequelize yang merepresentasikan hubungan data.');
addParagraph('User ||--o{ Booking');
addParagraph('Booking ||--o{ BookingStatusHistory');
addParagraph('Booking ||--|| Payment');
addParagraph('EducationalPackage ||--o{ Booking');
addParagraph('Activity ||--o{ Booking');

addHeading('4.2.2. Hasil Perancangan Basis Data', 2);
addParagraph('Basis data yang digunakan dalam proyek adalah basis data relasional dengan model utama berupa User, EducationalPackage, Activity, Booking, Payment, PaymentSetting, AvailabilitySlot, Notification, dan BookingStatusHistory. Struktur ini mendukung proses reservasi, status pembayaran, dan rekapitulasi data untuk dashboard Pimpinan.');
addTable(['Tabel', 'Fungsi Utama', 'Catatan Penting'], [
  ['Users', 'Menyimpan data akun pengguna dan role.', 'Field role: user, admin, pimpinan.'],
  ['EducationalPackages', 'Menyimpan data paket edukasi.', 'Terdapat nama, harga, durasi, fasilitas.'],
  ['Activities', 'Menyimpan data kegiatan edukasi.', 'Aktif / nonaktif dan tersedia / tidak tersedia.'],
  ['Bookings', 'Menyimpan data reservasi dan status.', 'Tanggal kunjungan, paket, kegiatan, dan status.'],
  ['Payments', 'Menyimpan bukti pembayaran dan status verifikasi.', 'SUBMITTED, VERIFIED, REJECTED.'],
  ['PaymentSettings', 'Menyimpan rekening tujuan pembayaran.', 'Dipakai untuk menampilkan rekening transfer.']
]);
addParagraph('Hubungan antar tabel dibangun melalui primary key dan foreign key. Booking berelasi dengan User, EducationalPackage, Payment, dan BookingStatusHistory. Hubungan ini menjadikan data reservasi, pembayaran, dan status dapat dipantau secara terpadu untuk keperluan operasional dan evaluasi.');

addHeading('4.2.3. Hasil Perancangan Antarmuka Pengguna (UI/UX)', 2);
addParagraph('Rancangan antarmuka pengguna pada sistem disesuaikan dengan kebutuhan masing-masing peran. Pengunjung membutuhkan tampilan yang sederhana, informatif, dan mudah dipahami. Admin membutuhkan tampilan yang fokus pada pengelolaan operasional dan validasi transaksi. Pimpinan membutuhkan dashboard yang ringkas dan kaya informasi analitik.');
addBullet('Pengunjung: halaman beranda, katalog, login, register, booking wizard, pembayaran, dashboard pengguna, serta riwayat booking.');
addBullet('Admin: dashboard operasional, pengelolaan paket, kegiatan, booking, verifikasi pembayaran, serta pengaturan rekening.');
addBullet('Pimpinan: dashboard ringkasan, grafik analitik, filter periode, dan tabel rekapitulasi.');

addHeading('4.3. Hasil Implementasi Sistem', 1);
addHeading('4.3.1. Halaman Pengunjung', 2);
addParagraph('Pada sisi pengunjung, sistem menyediakan beberapa halaman utama yang berfungsi sebagai titik masuk layanan. Halaman-halaman tersebut mencakup Beranda, Katalog Paket, Login, Registrasi, Dashboard Pengunjung, Form Reservasi, Halaman Pembayaran, serta detail booking.');
addBullet('Halaman Beranda: menampilkan informasi umum layanan kunjungan edukasi serta akses ke menu utama sistem.');
addBullet('Halaman Katalog: menampilkan daftar paket edukasi beserta rincian harga, durasi, dan fasilitas.');
addBullet('Halaman Login dan Registrasi: digunakan untuk autentikasi pengguna dan akses ke dashboard.');
addBullet('Halaman Pemesanan: memuat alur booking dan validasi otomatis.');
addBullet('Halaman Pembayaran: menampilkan rekening tujuan dan form unggah bukti transfer.');
addBullet('Halaman Riwayat dan Status Pemesanan: menampilkan status reservasi dan riwayat pembayaran.');

addHeading('4.3.2. Halaman Pengelola (Admin)', 2);
addParagraph('Dashboard Admin merupakan bagian penting dalam pengelolaan operasional sistem. Berdasarkan hasil pemeriksaan source code, Admin dapat melakukan pengelolaan paket, kegiatan edukasi, reservasi, pembayaran, dan data pengguna.');
addBullet('Dashboard Admin: menampilkan ringkasan jumlah booking dan status operasional.');
addBullet('Pengelolaan Paket Kunjungan: menambah, memperbarui, serta mengatur status paket.');
addBullet('Pengelolaan Kegiatan: mengatur nama, kategori, status aktif, dan ketersediaan kegiatan.');
addBullet('Pengelolaan Reservasi: meninjau daftar booking berdasarkan status dan kata kunci pencarian.');
addBullet('Verifikasi Pembayaran: mengonfirmasi atau menolak bukti transfer yang diunggah pengunjung.');

addHeading('4.3.3. Halaman Pimpinan', 2);
addParagraph('Halaman Pimpinan merupakan pengembangan tambahan yang menandai perluasan fungsi sistem dari kebutuhan awal proposal. Dashboard Pimpinan menyediakan akses khusus untuk melihat rekapitulasi dan statistik operasional kunjungan edukasi.');
addParagraph('Fitur pada dashboard Pimpinan mencakup ringkasan total kunjungan, total peserta, total pemesanan, pendapatan terverifikasi, grafik kegiatan paling diminati dan kurang diminati, grafik jenjang pendidikan, grafik kunjungan berdasarkan periode, grafik paket, grafik status pemesanan, grafik pendapatan, serta tabel rekapitulasi dengan filter dan ekspor data.');

addHeading('4.4. Hasil Pengujian Sistem', 1);
addHeading('4.4.1. Metode Pengujian Sistem', 2);
addParagraph('Metode pengujian yang paling sesuai untuk sistem ini adalah black box testing. Pengujian dilakukan dengan fokus pada masukan, proses, dan keluaran yang diharapkan dari fungsi utama sistem. Fokus pengujian mencakup autentikasi, reservasi, pembayaran, verifikasi pembayaran, dashboard pengguna, dashboard Admin, dan dashboard Pimpinan.');
addParagraph('Pada proyek yang tersedia, belum ditemukan dokumentasi uji formal yang mencantumkan daftar seluruh test case secara terperinci. Oleh karena itu, hasil pengujian dapat dilengkapi lebih lanjut oleh penulis jika hasil uji aktual telah tersedia.');

addHeading('4.4.2. Pengujian Halaman Pengunjung', 2);
addTable(['No.', 'Fitur yang Diuji', 'Skenario Pengujian', 'Hasil yang Diharapkan', 'Hasil Aktual', 'Kesimpulan'], [
  ['1', 'Registrasi akun', 'Pengunjung memasukkan data yang lengkap', 'Akun berhasil dibuat dan login otomatis', '[HASIL PENGUJIAN PERLU DIISI]', '[HASIL PENGUJIAN PERLU DIISI]'],
  ['2', 'Login pengguna', 'Login dengan kredensial valid', 'Dashboard pengguna tampil', '[HASIL PENGUJIAN PERLU DIISI]', '[HASIL PENGUJIAN PERLU DIISI]'],
  ['3', 'Reservasi booking', 'Input data dan pilih dua kegiatan', 'Booking dibuat dengan status awal PENDING_REVIEW', '[HASIL PENGUJIAN PERLU DIISI]', '[HASIL PENGUJIAN PERLU DIISI]'],
  ['4', 'Upload bukti pembayaran', 'Unggah bukti transfer', 'Status berubah menjadi PAYMENT_SUBMITTED', '[HASIL PENGUJIAN PERLU DIISI]', '[HASIL PENGUJIAN PERLU DIISI]']
]);

addHeading('4.4.3. Pengujian Halaman Pengelola (Admin)', 2);
addTable(['No.', 'Fitur yang Diuji', 'Skenario Pengujian', 'Hasil yang Diharapkan', 'Hasil Aktual', 'Kesimpulan'], [
  ['1', 'Login Admin', 'Masuk dengan akun admin', 'Akses dashboard admin', '[HASIL PENGUJIAN PERLU DIISI]', '[HASIL PENGUJIAN PERLU DIISI]'],
  ['2', 'Pengelolaan paket', 'Tambah atau ubah paket', 'Paket tampil di katalog', '[HASIL PENGUJIAN PERLU DIISI]', '[HASIL PENGUJIAN PERLU DIISI]'],
  ['3', 'Pengelolaan kegiatan', 'Aktifkan atau nonaktifkan kegiatan', 'Kegiatan tidak muncul saat dipilih', '[HASIL PENGUJIAN PERLU DIISI]', '[HASIL PENGUJIAN PERLU DIISI]'],
  ['4', 'Verifikasi pembayaran', 'Admin mengecek bukti transfer', 'Booking berubah menjadi CONFIRMED', '[HASIL PENGUJIAN PERLU DIISI]', '[HASIL PENGUJIAN PERLU DIISI]']
]);

addHeading('4.4.4. Pengujian Halaman Pimpinan', 2);
addTable(['No.', 'Fitur yang Diuji', 'Skenario Pengujian', 'Hasil yang Diharapkan', 'Hasil Aktual', 'Kesimpulan'], [
  ['1', 'Login Pimpinan', 'Masuk dengan akun pimpinan', 'Dashboard pimpinan terbuka', '[HASIL PENGUJIAN PERLU DIISI]', '[HASIL PENGUJIAN PERLU DIISI]'],
  ['2', 'Dashboard statistik', 'Buka dashboard', 'Tampilan statistik dan grafik muncul', '[HASIL PENGUJIAN PERLU DIISI]', '[HASIL PENGUJIAN PERLU DIISI]'],
  ['3', 'Filter periode', 'Pilih periode tertentu', 'Data berubah sesuai filter', '[HASIL PENGUJIAN PERLU DIISI]', '[HASIL PENGUJIAN PERLU DIISI]'],
  ['4', 'Export data', 'Ekspor laporan', 'File CSV juga terunduh', '[HASIL PENGUJIAN PERLU DIISI]', '[HASIL PENGUJIAN PERLU DIISI]']
]);

addHeading('4.5. Pembahasan', 1);
addHeading('4.5.1. Pembahasan Hasil Pengembangan Sistem', 2);
addParagraph('Pengembangan sistem ini menunjukkan bahwa website telah berhasil mengintegrasikan kebutuhan informasi layanan, reservasi, pembayaran, dan monitoring analitik dalam satu platform. Dari sisi fungsional, sistem memiliki kemampuan untuk mengelola data pemesanan sampai tahap verifikasi serta memunculkan informasi statistik untuk Pimpinan.');
addParagraph('Penerapan autentikasi dan pembagian role memudahkan sistem membedakan hak akses. Pengunjung mengakses fungsi layanan umum dan reservasi, Admin memelihara data operasional, serta Pimpinan memantau performa layanan melalui dashboard analitik. Keseimbangan fungsi ini membuat sistem tidak hanya membantu transaksi, tetapi juga mendukung pengambilan keputusan.');

addHeading('4.5.2. Pembahasan Fitur Pengunjung', 2);
addParagraph('Fitur bagi pengunjung menjadi landasan utama penggunaan website. Pengunjung dapat memperoleh informasi paket edukasi, kegiatan yang tersedia, serta mekanisme reservasi dan pembayaran yang jelas. Dengan adanya proses registrasi dan login, sistem dapat membedakan pengguna berdasarkan akun masing-masing. Selain itu, data reservasi yang tercatat di database memungkinkan pengguna memantau status kunjungan secara mandiri.');

addHeading('4.5.3. Pembahasan Fitur Pengelola (Admin)', 2);
addParagraph('Admin memiliki peran sentral dalam menjaga proses operasional. Sistem membantu Admin untuk mengelola master data paket dan kegiatan edukasi, memantau reservasi, menilai kelengkapan data pengunjung, serta memverifikasi pembayaran. Dalam praktiknya, Admin dapat memutuskan apakah booking layak disetujui, revisi, ditolak, atau dikonfirmasi setelah pembayaran sah.');

addHeading('4.5.4. Pembahasan Dashboard Pimpinan', 2);
addParagraph('Role Pimpinan merupakan pengembangan yang memberikan manfaat strategis untuk unit pengelola. Dashboard Pimpinan memungkinkan pimpinan memantau perkembangan pelayanan secara menyeluruh tanpa perlu mengecek data satu per satu. Informasi yang ditampilkan meliputi total kunjungan, total peserta, jumlah pemesanan, pendapatan yang telah terverifikasi, serta visualisasi data berdasarkan kegiatan, jenjang pendidikan, paket, dan periode.');

addHeading('4.5.5. Kesesuaian Hasil dengan Tujuan Penelitian', 2);
addParagraph('Hasil implementasi sistem menunjukkan bahwa website yang dikembangkan telah sesuai dengan tujuan utama penelitian, yaitu memudahkan pengunjung memperoleh informasi, melakukan reservasi, dan memantau status layanan. Di sisi lain, sistem juga membantu pengelola dalam mengelola data reservasi, aktivitas, serta pembayaran dengan lebih terstruktur. Penambahan role Pimpinan menjadikan sistem lebih lengkap karena memiliki fitur monitoring dan evaluasi layanan berbasis data.');

addHeading('4.5.6. Kendala dan Solusi Pengembangan Sistem', 2);
addParagraph('Pada struktur proyek yang tersedia, kendala yang paling umum adalah kebutuhan validasi data dan pengelolaan akses antarrole. Oleh karena itu, solusi yang diterapkan adalah validasi backend, penggunaan middleware autentikasi, serta pembatasan role pada route sistem. Langkah ini menjaga integritas data dan meminimalkan kesalahan akses maupun error saat proses booking dan pembayaran.');

addHeading('Kesimpulan', 1);
addParagraph('Sistem Informasi Kunjungan Edukasi berbasis web yang dikembangkan telah berhasil mewujudkan layanan reservasi digital untuk POLINELA. Sistem ini tidak hanya memudahkan pengunjung dalam mencari informasi dan mengajukan kunjungan, tetapi juga memberikan dukungan operasional yang kuat bagi Admin dan alat evaluasi bagi Pimpinan. Dengan pengelolaan data yang terdokumentasi, status yang terstruktur, serta dashboard yang informatif, sistem ini sesuai dengan kebutuhan digitalisasi layanan kunjungan edukasi pada unit pengelola.');

doc.end();
console.log('PDF generated:', output);
